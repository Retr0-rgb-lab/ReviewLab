// Statistics view: the result of the current level, counted from the state of its cards.
//
// The big ring in the middle is the same component as the small one in the left
// rail of the ordinary view. It shows the share of the marked cards that are
// mastered. The completion rate below it uses the other denominator: the cards
// of the whole level.

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MasteryDial from '../components/MasteryDial.jsx'
import EmptyCardMark from '../components/EmptyCardMark.jsx'
import FileTree from '../components/FileTree.jsx'
import Overlay from '../components/Overlay.jsx'
import TopBar from '../components/TopBar.jsx'
import { folderPath, zenPath } from './routes.js'
import { clearMarks, loadLevel, loadTree, useLevel, useTree } from '../dataStore.js'
import { clearMarksText } from './fileActions.js'
import { firstCardWithMastery } from './reviewPass.js'
import { useTreePanel } from './useTreePanel.js'
import { ancestorChain, errorText, orderLevel, plural } from './treeHelpers.js'
import './StatsView.css'

// A card counts as marked when it is mastered or not mastered. An unmarked card is not a mistake.
export function markedCount(cards) {
    if (!Array.isArray(cards)) {
        return 0
    }
    return cards.filter((card) => card?.mastery === 'mastered' || card?.mastery === 'unmastered').length
}

// The cards of the level that carry no mark at all. An unmarked card is not
// a mistake, so this number is shown in a quiet way and is never red.
export function unmarkedCount(cards) {
    if (!Array.isArray(cards)) {
        return 0
    }
    return cards.length - markedCount(cards)
}

// The rounded completion rate of the level. A level without cards has no rate at all.
export function completionRate(cards) {
    if (!Array.isArray(cards) || cards.length === 0) {
        return null
    }
    return Math.round((markedCount(cards) / cards.length) * 100)
}

// The rate with its numerator and denominator, for example "67% (2 of 3 cards marked)".
export function rateSummary(cards) {
    if (!Array.isArray(cards) || cards.length === 0) {
        return ''
    }
    return `${completionRate(cards)}% (${markedCount(cards)} of ${cards.length} cards marked)`
}

// The cards of this level that are mastered, oldest first.
export function masteredCards(cards) {
    if (!Array.isArray(cards)) {
        return []
    }
    return orderLevel((cards || []).filter((card) => card?.mastery === 'mastered'))
}

// The cards of this level that are not mastered, oldest first.
export function unmasteredCards(cards) {
    if (!Array.isArray(cards)) {
        return []
    }
    return orderLevel((cards || []).filter((card) => card?.mastery === 'unmastered'))
}

// One line for the list. Marks are removed so the row can ellipsize.
export function answerPreview(body) {
    const text = String(body ?? '')
        .replace(/\*\*/g, '')
        .replace(/__/g, '')
        .replace(/~~/g, '')
        .replace(/\*/g, '')
        .replace(/^- /gm, '')
        .replace(/^\d+\.\s+/gm, '')
        .replace(/\s+/g, ' ')
        .trim()
    return text || 'No answer yet.'
}

function useMaxWidth(px) {
    const [matches, setMatches] = useState(() => (
        typeof window !== 'undefined' && window.matchMedia(`(max-width: ${px}px)`).matches
    ))
    useEffect(() => {
        const media = window.matchMedia(`(max-width: ${px}px)`)
        const onChange = () => setMatches(media.matches)
        onChange()
        media.addEventListener('change', onChange)
        return () => media.removeEventListener('change', onChange)
    }, [px])
    return matches
}

export default function StatsView({
    folderId = null,
    theme = 'White',
    accountEmail = '',
    onOpenSearch = null,
    onSignOut = null,
    onToggleTheme = null,
}) {
    const navigate = useNavigate()
    const stored = useLevel(folderId)
    const tree = useTree()
    const folder = stored.folder
    const narrow = useMaxWidth(720)
    const seenRowIds = useRef(new Set())
    const panel = useTreePanel()
    const statsRef = useRef(null)
    const levelCards = stored.cards || []
    const total = levelCards.length
    const marked = markedCount(levelCards)
    const rate = completionRate(levelCards)
    const pending = useMemo(() => unmasteredCards(levelCards), [levelCards])
    const masteredList = useMemo(() => masteredCards(levelCards), [levelCards])
    const mastered = masteredList.length
    const notMastered = pending.length
    const unmarked = unmarkedCount(levelCards)
    const firstUnmastered = useMemo(() => firstCardWithMastery(levelCards, 'unmastered'), [levelCards])
    const firstUnmarked = useMemo(() => firstCardWithMastery(levelCards, 'unmarked'), [levelCards])
    const [clearOpen, setClearOpen] = useState(false)
    const [clearing, setClearing] = useState(false)
    const [clearProblem, setClearProblem] = useState('')

    useEffect(() => {
        setClearOpen(false)
        setClearProblem('')
    }, [folderId])

    const chain = tree.status === 'ready' ? ancestorChain(tree.folders, folder) : []
    const folderCount = useMemo(() => {
        if (!folder?.id || !Array.isArray(tree.folders)) {
            return 0
        }
        return tree.folders.filter((entry) => entry.parent_id === folder.id).length
    }, [tree.folders, folder])
    const dark = theme === 'Dark'

    function toggleTheme() {
        onToggleTheme?.()
    }

    const listSignature = [...masteredList, ...pending].map((card) => card.id).join('|')
    const listRef = useRef([])
    listRef.current = [...masteredList, ...pending]
    // A row springs in the first time its id is on screen. After that, moving
    // it between the two lists must not play the entrance again.
    useEffect(() => {
        const ids = listRef.current.map((card) => card.id).filter(Boolean)
        const timer = window.setTimeout(() => {
            for (const id of ids) {
                seenRowIds.current.add(id)
            }
        }, 720)
        return () => window.clearTimeout(timer)
    }, [listSignature])

    function openCard(card) {
        if (!card?.id || !folder?.id) {
            return
        }
        navigate(folderPath(folder.id, card.id))
    }

    // Clearing the marks of the level is the way a new round starts, so it
    // asks first and states how many marks go.
    function openClear() {
        setClearProblem('')
        setClearOpen(true)
    }

    function closeClear() {
        if (clearing) {
            return
        }
        setClearOpen(false)
    }

    async function confirmClear() {
        setClearing(true)
        const result = await clearMarks(folderId)
        setClearing(false)
        if (result && result.error) {
            setClearProblem(errorText(result.error, 'The marks could not be cleared.'))
            return
        }
        setClearOpen(false)
    }

    if (stored.status === 'error' && !stored.folder) {
        return (
            <div className="state state--error">
                <p className="state__title">The numbers could not be read.</p>
                <p className="state__text">{stored.error && stored.error.message ? stored.error.message : 'This level could not be loaded.'}</p>
                <button type="button" className="file-view__button" onClick={() => loadLevel(folderId, { force: true })}>
                    Try again
                </button>
                <button type="button" className="file-view__button" onClick={() => navigate(folderPath(folderId))}>
                    Open the file tree
                </button>
            </div>
        )
    }
    if (!stored.folder && stored.status !== 'ready') {
        return <p className="state__message">Loading the numbers…</p>
    }

    return (
        <section className="stats-view" data-theme={theme} ref={statsRef}>
            <TopBar
                title={folder?.name ? `Statistics of ${folder.name}` : 'Statistics'}
                breadcrumb={chain}
                currentInBreadcrumb={false}
                countsText={`${folderCount} folder${folderCount === 1 ? '' : 's'} · ${total} card${total === 1 ? '' : 's'}`}
                treeOpen={panel.treeOpen}
                onToggleTree={() => { loadTree(); panel.toggleTree() }}
                onOpenFolder={(id) => navigate(folderPath(id))}
                onOpenSearch={onOpenSearch}
                accountEmail={accountEmail}
                onSignOut={onSignOut}
                theme={theme}
                onToggleTheme={toggleTheme}
                divided
            />

            {total === 0 ? (
                <div className="state state--empty stats-view__empty">
                    <EmptyCardMark />
                    <p className="state__title">This level has no cards.</p>
                    <button type="button" className="file-view__button" onClick={() => navigate(folderPath(folderId))}>
                        Open this level
                    </button>
                </div>
            ) : (
                <div className={`stats-view__board${masteredList.length > 0 && pending.length > 0 ? ' stats-view__board--both' : (masteredList.length > 0 || pending.length > 0 ? ' stats-view__board--one' : ' stats-view__board--none')}`}>
                    <div className="stats-view__dial">
                        <MasteryDial
                            mastered={mastered}
                            unmastered={notMastered}
                            size={narrow ? 148 : 220}
                            showLabels={false}
                            marks
                            caption="Mastery share"
                            theme={theme}
                        />
                        <p className="stats-view__rate">
                            <span className="stats-view__rate-value">
                                {rate == null ? 'No cards' : `Completion ${rate}%`}
                            </span>
                            <span className="stats-view__rate-detail">
                                {rate == null ? '' : `${marked} of ${plural(total, 'card')} marked`}
                            </span>
                            <span className="stats-view__rate-unmarked">
                                <span className="stats-view__unmarked-dot" aria-hidden="true" />
                                {`${plural(unmarked, 'card')} unmarked`}
                            </span>
                        </p>
                        {/* The three numbers above say how the level stands.
                            These are the ways to act on them. */}
                        <div className="stats-view__actions">
                            <button
                                type="button"
                                className="stats-view__action stats-view__action--primary"
                                onClick={() => navigate(zenPath(folderId))}
                            >
                                Review this level
                            </button>
                            {firstUnmastered ? (
                                <button
                                    type="button"
                                    className="stats-view__action"
                                    onClick={() => navigate(zenPath(folderId, firstUnmastered.id))}
                                >
                                    Start at the first not mastered
                                </button>
                            ) : null}
                            {firstUnmarked ? (
                                <button
                                    type="button"
                                    className="stats-view__action"
                                    onClick={() => navigate(zenPath(folderId, firstUnmarked.id))}
                                >
                                    Start at the first unmarked
                                </button>
                            ) : null}
                            <button
                                type="button"
                                className="stats-view__action stats-view__action--quiet"
                                onClick={() => navigate(folderPath(folderId))}
                            >
                                Open this level
                            </button>
                            {marked > 0 ? (
                                <button
                                    type="button"
                                    className="stats-view__action stats-view__action--quiet"
                                    onClick={openClear}
                                >
                                    Clear the marks of this level
                                </button>
                            ) : null}
                        </div>
                    </div>
                    {masteredList.length > 0 ? (
                        <CardColumn
                            title="Mastered"
                            cards={masteredList}
                            onOpen={openCard}
                            onExit={() => navigate(folderPath(folder.id))}
                            seenRowIds={seenRowIds}
                        />
                    ) : null}
                    {pending.length > 0 ? (
                        <CardColumn
                            title="Not mastered"
                            cards={pending}
                            onOpen={openCard}
                            onExit={() => navigate(folderPath(folder.id))}
                            seenRowIds={seenRowIds}
                        />
                    ) : null}
                </div>
            )}

            <Overlay
                active={clearOpen}
                id="clear-marks"
                layerClassName="confirm-layer"
                panelClassName="confirm-dialog"
                labelledBy="clear-marks-title"
                initialFocus="[data-overlay-initial-focus]"
                restoreSelector=".stats-view__action--primary"
                inertContainer={statsRef}
                onDismiss={closeClear}
                onEscape={closeClear}
            >
                <h2 className="confirm-dialog__title" id="clear-marks-title">
                    Clear the marks of this level?
                </h2>
                <p className="confirm-dialog__text">{clearMarksText(marked)}</p>
                {clearProblem ? (
                    <p className="confirm-dialog__error" role="alert">{clearProblem}</p>
                ) : null}
                <div className="confirm-dialog__actions">
                    <button
                        type="button"
                        className="confirm-dialog__button"
                        data-overlay-initial-focus
                        onClick={closeClear}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="confirm-dialog__button confirm-dialog__button--danger"
                        disabled={clearing}
                        onClick={confirmClear}
                    >
                        {clearing ? 'Clearing…' : 'Clear the marks'}
                    </button>
                </div>
            </Overlay>

            {panel.treeOn ? (
                <FileTree
                    open={panel.treeOpen}
                    folders={tree.folders}
                    cards={tree.cards}
                    onOpenFolder={(next) => { panel.closeTree(); navigate(folderPath(next.id)) }}
                    onOpenCard={(card) => { panel.closeTree(); navigate(folderPath(card.folder_id, card.id)) }}
                    onClose={panel.closeTree}
                    containerRef={statsRef}
                />
            ) : null}
        </section>
    )
}

function answerLine(body) {
    return answerPreview(body)
}

function CardColumn({ title, cards, onOpen, onExit, seenRowIds }) {
    const listRef = useRef(null)

    function onKeyDown(event) {
        const buttons = listRef.current ? Array.from(listRef.current.querySelectorAll('.stats-view__unit')) : []
        const index = buttons.indexOf(document.activeElement)
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!buttons.length) {
                return
            }
            const step = event.key === 'ArrowDown' ? 1 : -1
            const next = index < 0 ? 0 : Math.min(buttons.length - 1, Math.max(0, index + step))
            buttons[next].focus()
            return
        }
        if (event.key === 'Escape') {
            event.preventDefault()
            onExit?.()
        }
    }

    return (
        <section className="stats-view__column" aria-label={title}>
            <h2 className="stats-view__column-title">{title}</h2>
            <ul className="stats-view__list" ref={listRef} onKeyDown={onKeyDown}>
                {cards.map((card, index) => {
                    const pops = !seenRowIds.current.has(card.id)
                    return (
                        <li
                            key={card.id}
                            className={`stats-view__row${pops ? ' stats-view__row--enter' : ''}`}
                            style={pops ? { '--row-i': Math.min(index, 8) } : undefined}
                        >
                            <button
                                type="button"
                                className="stats-view__unit"
                                onClick={() => onOpen(card)}
                            >
                                <span className="stats-view__question">{card.title || 'Untitled'}</span>
                                <span className="stats-view__answer">{answerLine(card.body)}</span>
                            </button>
                        </li>
                    )
                })}
            </ul>
        </section>
    )
}
