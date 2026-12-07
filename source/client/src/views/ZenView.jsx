// Zen mode: the whole screen belongs to one level of cards.
//
// There is no top bar, no sidebar, no dock and no breadcrumb here. The arc
// gallery of the components folder is the only thing on the screen, and three
// small buttons in the top right corner open the search, change the theme and
// leave the zen mode.
//
// The keyboard of the gallery is also the keyboard of this view: the arrow keys
// change the card and Enter flips it. Escape leaves the zen mode.
//
// The card is the same deck as the file view, including Mastered and Not
// mastered. Escape leaves. There is no favorite button and no editor here.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import ArcGallery, { rowSizeFor, wrapIndex } from '../components/ArcGallery.jsx'
import MasteryMarks from '../components/MasteryMarks.jsx'
import Overlay from '../components/Overlay.jsx'
import { isOverlayOpen } from '../overlayStack.js'
import { useLevel, writeCard } from '../dataStore.js'
import { folderPath, statsPath } from './routes.js'
import { firstCardWithMastery, passIsClosed, passSummaryText } from './reviewPass.js'
import { errorText, orderLevel } from './treeHelpers.js'
import './ZenView.css'

function zenNarrowSize(viewport) {
    return {
        w: Math.max(300, Math.min(360, viewport - 32)),
        h: 440,
    }
}

function zenSizeFor(viewport) {
    if (viewport < 720) {
        return zenNarrowSize(viewport)
    }
    return rowSizeFor(viewport)
}

// The view model of a card that was just created: fixed title, empty body, no mark.
export function newZenCard(card) {
    return {
        kind: 'card',
        id: card?.id ?? null,
        title: card?.title ?? 'New page',
        body: card?.body ?? '',
        mastery: card?.mastery ?? 'unmarked',
        folder_id: card?.folder_id ?? null,
        created_at: card?.created_at ?? null,
        updated_at: card?.updated_at ?? null,
    }
}

// A level row is either a folder or a card.
export function rowKind(item) {
    if (!item) {
        return 'card'
    }
    if (item.kind === 'folder' || item.kind === 'card') {
        return item.kind
    }
    return item.title !== undefined ? 'card' : 'folder'
}

// The mark of the theme button. The view draws it itself, so the button does
// not depend on an icon of the package.
function ThemeMark() {
    return (
        <svg className="zen-view__mark" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
            <path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" />
        </svg>
    )
}

export default function ZenView({
    folderId,
    itemId = null,
    theme = 'White',
    onOpenSearch = null,
    onToggleTheme = null,
}) {
    const navigate = useNavigate()
    const location = useLocation()
    const stored = useLevel(folderId)
    const cards = stored.cards
    const status = stored.stale || cards.length ? 'ready' : (stored.status === 'idle' ? 'loading' : stored.status)
    const message = errorText(stored.error, '')
    const [activeIndex, setActiveIndex] = useState(0)
    const [announcement, setAnnouncement] = useState('')
    // A pass is the trip through every card of the level once. It is kept in
    // the browser only: the ids that were seen, and whether the pass closed.
    const [passDone, setPassDone] = useState(false)
    const seenRef = useRef(new Set())
    const zenRef = useRef(null)

    // The file view hands over its current card without putting the id in the
    // address. The id is read once for this history entry. A refresh has no
    // state, so the earliest card stays the refresh behavior. After the student
    // moves to another card, a later reload must not jump back to the handed one.
    const handedCardId = useRef(null)
    const keepIndex = useRef(false)
    const entryKey = useRef(null)
    if (entryKey.current !== location.key) {
        entryKey.current = location.key
        keepIndex.current = false
        const cardId = location.state && location.state.cardId
        handedCardId.current = !itemId && cardId ? cardId : null
    }

    // A route card wins (search and stats). Otherwise the card handed over with
    // this visit is used, and a visit with no card falls back to the earliest one.
    useEffect(() => {
        if (!cards.length) {
            setActiveIndex(0)
            return
        }
        const fromRoute = itemId ? cards.findIndex((card) => card.id === itemId) : -1
        if (fromRoute >= 0) {
            setActiveIndex(fromRoute)
            return
        }
        if (keepIndex.current) {
            setActiveIndex((index) => (index >= 0 && index < cards.length ? index : 0))
            return
        }
        const handed = handedCardId.current
        const fromHand = handed ? cards.findIndex((card) => card.id === handed) : -1
        const oldest = orderLevel(cards)[0]
        const oldestIndex = oldest ? cards.findIndex((card) => card.id === oldest.id) : 0
        setActiveIndex(fromHand >= 0 ? fromHand : (oldestIndex >= 0 ? oldestIndex : 0))
    }, [cards, itemId])

    // The card that is in the focus. The index is kept inside the level, so a
    // level that became shorter does not point outside of it.
    const safeIndex = cards.length ? Math.min(activeIndex, cards.length - 1) : 0

    // Moving inside zen drops the handed card, so a later reload keeps this card.
    const onActiveIndexChange = useCallback((index) => {
        keepIndex.current = true
        handedCardId.current = null
        setActiveIndex(index)
        // The pass closes when the move lands on a card that was already seen
        // and every card of the level has been seen. Moving back and forth
        // over the same cards does not close it.
        const card = cards[index]
        if (!card) {
            return
        }
        const seen = seenRef.current
        const closed = seen.has(card.id) && passIsClosed(cards, seen)
        seen.add(card.id)
        if (closed) {
            setPassDone(true)
        }
    }, [cards])

    // Leaving the zen mode returns to the file view of the level, at the card
    // that is in the focus.
    const exit = useCallback(() => {
        const card = cards[safeIndex]
        if (card && card.id) {
            navigate(folderPath(folderId, card.id))
            return
        }
        navigate(folderPath(folderId))
    }, [cards, folderId, navigate, safeIndex])

    const active = cards[safeIndex] || null
    const firstUnmastered = useMemo(() => firstCardWithMastery(cards, 'unmastered'), [cards])

    // A pass belongs to one level, so another level starts another pass.
    useEffect(() => {
        seenRef.current = new Set()
        setPassDone(false)
    }, [folderId])

    // The card on screen counts as seen, whatever brought it there.
    useEffect(() => {
        if (active?.id) {
            seenRef.current.add(active.id)
        }
    }, [active?.id])

    // The pass goes on from the card that is on screen. The seen cards start
    // again, so the next pass has to go through the level once more.
    function keepGoing() {
        seenRef.current = new Set(active?.id ? [active.id] : [])
        setPassDone(false)
    }

    function startAtFirstNotMastered() {
        if (!firstUnmastered) {
            keepGoing()
            return
        }
        const index = cards.findIndex((card) => card.id === firstUnmastered.id)
        seenRef.current = new Set([firstUnmastered.id])
        setPassDone(false)
        if (index >= 0) {
            keepIndex.current = true
            handedCardId.current = null
            setActiveIndex(index)
        }
    }

    async function applyMastery(cardId, mastery) {
        const card = cards.find((entry) => entry.id === cardId)
        if (!card || card.mastery === mastery) {
            return
        }
        setAnnouncement(`Marked ${card.title || 'card'} as ${mastery === 'mastered' ? 'mastered' : 'not mastered'}.`)
        await writeCard(folderId, cardId, { mastery })
    }

    useEffect(() => {
        if (!active || !cards.length) {
            return
        }
        setAnnouncement(`Card ${safeIndex + 1} of ${cards.length}: ${active.title || 'Untitled'}`)
    }, [active?.id, safeIndex, cards.length])

    useEffect(() => {
        function onMasteryKey(event) {
            if (event.ctrlKey || event.metaKey || event.altKey || isOverlayOpen()) {
                return
            }
            const target = event.target
            if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) {
                return
            }
            if (!active) {
                return
            }
            const key = event.key.toLowerCase()
            if (key === '1' || key === 'm') {
                event.preventDefault()
                applyMastery(active.id, 'mastered')
            } else if (key === '2' || key === 'u') {
                event.preventDefault()
                applyMastery(active.id, 'unmastered')
            }
        }
        window.addEventListener('keydown', onMasteryKey)
        return () => window.removeEventListener('keydown', onMasteryKey)
    }, [active, cards, folderId])

    const [viewportWidth, setViewportWidth] = useState(() => (typeof window === 'undefined' ? 1200 : window.innerWidth))
    useEffect(() => {
        const measure = () => setViewportWidth(window.innerWidth)
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [])
    const deckSize = zenSizeFor(viewportWidth)
    const zenNarrow = zenNarrowSize(viewportWidth)

    function toggleTheme() {
        onToggleTheme?.()
    }

    // Escape leaves the zen mode. A field that has the focus keeps the key:
    // the input ends first and the zen mode stays.
    useEffect(() => {
        function onKeyDown(event) {
            if (event.key !== 'Escape' || isOverlayOpen()) {
                return
            }
            const target = event.target
            if (target instanceof HTMLElement && target.closest('input, textarea, [contenteditable]')) {
                if (typeof target.blur === 'function') {
                    target.blur()
                }
                return
            }
            if (target instanceof HTMLElement && target.closest('.search-layer')) {
                // The search layer is above the zen mode and closes itself.
                return
            }
            event.preventDefault()
            exit()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [exit])

    return (
        <section className="zen-view" data-theme={theme} ref={zenRef}>
            <div className="zen-view__controls">
                <button
                    type="button"
                    className="zen-view__button"
                    aria-label="Search"
                    title="Search"
                    onClick={() => onOpenSearch?.()}
                >
                    <HugeiconsIcon icon={Search01Icon} size={16} color="currentColor" aria-hidden="true" />
                </button>
                <button
                    type="button"
                    className="zen-view__button"
                    aria-label={theme === 'Dark' ? 'Use the White theme' : 'Use the Dark theme'}
                    title={theme === 'Dark' ? 'Use the White theme' : 'Use the Dark theme'}
                    onClick={toggleTheme}
                >
                    <ThemeMark />
                </button>
                <button
                    type="button"
                    className="zen-view__button"
                    aria-label="Leave the zen mode"
                    title="Leave the zen mode"
                    onClick={exit}
                >
                    <HugeiconsIcon icon={Cancel01Icon} size={16} color="currentColor" aria-hidden="true" />
                </button>
            </div>

            <div className="zen-view__stage">
                {status === 'ready' ? (
                    <ArcGallery
                        cards={cards}
                        activeIndex={safeIndex}
                        onActiveIndexChange={onActiveIndexChange}
                        onFlip={() => {}}
                        narrow={zenNarrow}
                        theme={theme}
                        keysEnabled={!passDone}
                        dragEnabled={!passDone}
                    />
                ) : null}
                {status === 'ready' && active ? (
                    <div
                        className="zen-view__marks"
                        style={{ '--mark-w': `${deckSize.w}px`, '--mark-h': `${deckSize.h}px` }}
                    >
                        <MasteryMarks
                            card={active}
                            onMastery={applyMastery}
                            index={safeIndex}
                            total={cards.length}
                            onPrev={() => onActiveIndexChange(wrapIndex(safeIndex - 1, cards.length))}
                            onNext={() => onActiveIndexChange(wrapIndex(safeIndex + 1, cards.length))}
                        />
                    </div>
                ) : null}
            </div>

            {status === 'loading' ? <p className="zen-view__message">Loading the cards…</p> : null}
            {status === 'error' ? <p className="zen-view__message" role="alert">{message}</p> : null}
            <div className="visually-hidden" aria-live="polite" aria-atomic="true">{announcement}</div>

            {/* The end of a pass. It is the one moment the zen mode says
                something, so it is a dialog and not a new button on the
                screen. Nothing is written here: the numbers are counted from
                the cards as they are now. */}
            <Overlay
                active={passDone}
                id="pass-summary"
                layerClassName="zen-view__summary-layer"
                panelClassName="zen-view__summary"
                labelledBy="pass-summary-title"
                initialFocus="[data-overlay-initial-focus]"
                inertContainer={zenRef}
                dismissOnOutside={false}
                onEscape={keepGoing}
            >
                <h2 className="zen-view__summary-title" id="pass-summary-title">
                    One pass is done
                </h2>
                <p className="zen-view__summary-text">{passSummaryText(cards)}</p>
                <div className="zen-view__summary-actions">
                    <button
                        type="button"
                        className="zen-view__summary-button zen-view__summary-button--primary"
                        data-overlay-initial-focus
                        onClick={() => navigate(statsPath(folderId))}
                    >
                        See the numbers
                    </button>
                    {firstUnmastered ? (
                        <button
                            type="button"
                            className="zen-view__summary-button"
                            onClick={startAtFirstNotMastered}
                        >
                            Start again at the first not mastered
                        </button>
                    ) : null}
                    <button
                        type="button"
                        className="zen-view__summary-button"
                        onClick={keepGoing}
                    >
                        Keep going
                    </button>
                </div>
            </Overlay>
        </section>
    )
}
