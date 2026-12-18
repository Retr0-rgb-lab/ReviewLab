// The file view lays one level out. Reading, editing, creating and the tree live in hooks.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import { StarIcon } from '@hugeicons/core-free-icons'

import ArcGallery, { rowSizeFor } from '../components/ArcGallery.jsx'
import MasteryMarks from '../components/MasteryMarks.jsx'
import CardWheel from '../components/CardWheel.jsx'
import CreateMenu from '../components/CreateMenu.jsx'
import Dock from '../components/Dock.jsx'
import EditBoard from '../components/EditBoard.jsx'
import EmptyCardMark from '../components/EmptyCardMark.jsx'
import FileTree from '../components/FileTree.jsx'
import FavoritesRail from '../components/FavoritesRail.jsx'
import MasteryDial from '../components/MasteryDial.jsx'
import NewFolderDialog from '../components/NewFolderDialog.jsx'
import TopBar from '../components/TopBar.jsx'
import UnsavedDialog from '../components/UnsavedDialog.jsx'
import { isOverlayOpen } from '../overlayStack.js'
import { clearProblem, loadLevel, loadTree, reportProblem, useTree, writeCard } from '../dataStore.js'
import { renameFolder } from './fileActions.js'
import { useCardEditor } from './useCardEditor.js'
import { useCreateItem } from './useCreateItem.js'
import { useLevel } from './useLevel.js'
import { useLevelTitle } from './useLevelTitle.js'
import { useTreePanel } from './useTreePanel.js'
import { folderPath, statsPath, zenPath } from './routes.js'
import { errorText, folderChain, plural } from './treeHelpers.js'
import { validateName } from './validation.js'
import './FileView.css'

export default function FileView({
    folderId,
    itemId = null,
    theme = 'White',
    accountEmail = '',
    onOpenSearch = null,
    onRequestDelete = null,
    onSignOut = null,
    onToggleTheme = null,
}) {
    const navigate = useNavigate()
    const treeSnap = useTree()
    const tree = { folders: treeSnap.folders || [], cards: treeSnap.cards || [] }
    const treeStatus = treeSnap.status
    const [dockVisible, setDockVisible] = useState(true)
    const [flipRequest, setFlipRequest] = useState(0)
    const [stageTop, setStageTop] = useState(0)
    const [deckSize, setDeckSize] = useState(() => rowSizeFor(typeof window === 'undefined' ? 1200 : window.innerWidth))
    const [favoritesOnly, setFavoritesOnly] = useState(false)
    const [announcement, setAnnouncement] = useState('')

    const scrollTopRef = useRef(0)
    const dockLockUntilRef = useRef(0)
    const pendingEditId = useRef(null)
    const leftRef = useRef(null)
    const rootRef = useRef(null)
    const navIntent = useRef(null)
    const suppressEmptyItem = useRef(false)

    const reportError = useCallback((message) => {
        reportProblem(typeof message === 'string' ? { status: 400, code: 'INVALID', message } : message)
    }, [])

    const clearError = useCallback(() => {
        clearProblem()
    }, [])

    const changed = useCallback(() => {
        if (folderId) {
            loadLevel(folderId, { force: true, touchTree: true })
        }
    }, [folderId])

    const {
        level,
        status,
        loadError,
        cards,
        cardsWithBody,
        active,
        setActiveIndex,
        reload,
    } = useLevel({
        folderId,
        itemId,
        navigate,
        pendingEditId,
        onOpenCreated: () => editorRef.current?.setEditing(true),
        suppressEmptyItem,
    })
    suppressEmptyItem.current = favoritesOnly && !cardsWithBody.some((card) => card.favorite)

    const shown = useMemo(
        () => (favoritesOnly ? cardsWithBody.filter((card) => card.favorite) : cardsWithBody),
        [favoritesOnly, cardsWithBody],
    )
    const shownIndex = active ? Math.max(0, shown.findIndex((card) => card.id === active.id)) : 0

    const selectCard = useCallback((index) => {
        const card = shown[index]
        const fullIndex = card ? cardsWithBody.findIndex((entry) => entry.id === card.id) : -1
        if (fullIndex >= 0) {
            setActiveIndex(fullIndex)
        }
        if (card && folderId) {
            navigate(folderPath(folderId, card.id), { replace: true })
        }
    }, [shown, cardsWithBody, folderId, navigate, setActiveIndex])

    const editorRef = useRef(null)
    const editor = useCardEditor({
        active,
        activeIndex: shownIndex,
        cardCount: shown.length,
        selectCard,
        reportError,
        clearError,
        changed,
    })
    editorRef.current = editor

    const folder = level ? level.folder : null
    const title = useLevelTitle({
        folder,
        reportError,
        clearError,
        changed,
        onOpenSearch,
    })

    const creator = useCreateItem({
        folderId,
        pendingEditId,
        reportError,
        clearError,
        changed,
        onCardCreated: () => setFavoritesOnly(false),
    })

    const panel = useTreePanel()

    const breadcrumb = useMemo(() => {
        if (!folder) {
            return []
        }
        return folderChain(tree.folders, folder.id)
    }, [folder, tree])

    const childFolders = level ? (level.folders || []) : []
    const masteredCount = cards.filter((card) => card.mastery === 'mastered').length
    const unmasteredCount = cards.filter((card) => card.mastery === 'unmastered').length
    const favoriteCount = cards.filter((card) => card.favorite).length
    const treeReady = true

    useEffect(() => {
        if (status !== 'ready' || !level || !level.folder || level.folder.id !== folderId) {
            return
        }
        const intent = navIntent.current
        if (!favoritesOnly) {
            navIntent.current = null
            return
        }
        const current = itemId ? cardsWithBody.find((card) => card.id === itemId) : null
        if (itemId && !current) {
            return
        }
        navIntent.current = null
        if (intent === 'explicit') {
            if (current && !current.favorite) {
                setFavoritesOnly(false)
            }
            return
        }
        if (intent && intent === itemId) {
            return
        }
        if (current && current.favorite) {
            return
        }
        const visible = cardsWithBody.filter((card) => card.favorite)
        if (visible[0]) {
            navIntent.current = visible[0].id
            navigate(folderPath(folderId, visible[0].id), { replace: true })
            return
        }
        if (itemId) {
            navIntent.current = 'cleared'
            navigate(folderPath(folderId), { replace: true })
        }
    }, [status, level, folderId, itemId, favoritesOnly, cardsWithBody, navigate])

    useEffect(() => {
        let previous = window.scrollY
        function onWindowScroll() {
            const top = window.scrollY
            const now = performance.now()
            if (top <= 8) {
                setDockVisible(true)
                previous = top
                return
            }
            if (now < dockLockUntilRef.current) {
                previous = top
                return
            }
            if (top > previous + 20) {
                setDockVisible(false)
                dockLockUntilRef.current = now + 180
            } else if (top < previous - 12) {
                setDockVisible(true)
                dockLockUntilRef.current = now + 180
            }
            previous = top
        }
        function onWindowPointerMove(event) {
            if (window.innerHeight - event.clientY < 80) {
                setDockVisible((visible) => (visible ? visible : true))
            }
        }
        window.addEventListener('scroll', onWindowScroll, { passive: true })
        window.addEventListener('pointermove', onWindowPointerMove)
        return () => {
            window.removeEventListener('scroll', onWindowScroll)
            window.removeEventListener('pointermove', onWindowPointerMove)
        }
    }, [])

    useEffect(() => {
        const measure = () => setDeckSize(rowSizeFor(window.innerWidth))
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [])

    // The search shortcut closes the tree panel before the search opens.
    useEffect(() => {
        if (!panel.treeOpen) {
            return undefined
        }
        function onKeyDown(event) {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault()
                event.stopPropagation()
                panel.closeTree()
                onOpenSearch?.()
            }
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
    }, [panel.treeOpen, panel.closeTree, onOpenSearch])

    useLayoutEffect(() => {
        const node = leftRef.current
        if (!node) {
            return undefined
        }
        const measure = () => {
            if (node.offsetHeight < 8) {
                return
            }
            const next = node.offsetHeight + 28
            setStageTop((current) => (current === next ? current : next))
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(node)
        return () => observer.disconnect()
    }, [editor.editing, cards.length])

    async function applyMastery(cardId, mastery) {
        const card = cards.find((entry) => entry.id === cardId)
        if (!card || card.mastery === mastery) {
            return
        }
        setAnnouncement(`Marked ${card.title || 'card'} as ${mastery === 'mastered' ? 'mastered' : 'not mastered'}.`)
        await writeCard(folderId, cardId, { mastery })
    }

    useEffect(() => {
        if (!active || !shown.length) {
            return
        }
        setAnnouncement(`Card ${shownIndex + 1} of ${shown.length}: ${active.title || 'Untitled'}`)
    }, [active?.id, shownIndex, shown.length])

    useEffect(() => {
        function onKeyDown(event) {
            if (event.ctrlKey || event.metaKey || event.altKey) {
                return
            }
            if (editor.editing || title.titleEditing || isOverlayOpen()) {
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
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [active, editor.editing, title.titleEditing, cards, folderId])

    async function applyFavorite(cardId, favorite) {
        const card = cards.find((entry) => entry.id === cardId)
        if (!card) {
            return
        }
        await writeCard(folderId, cardId, { favorite })
        if (favoritesOnly && !favorite) {
            const visible = shown.filter((entry) => entry.id !== cardId)
            const position = shown.findIndex((entry) => entry.id === cardId)
            const next = visible[position] || visible[position - 1] || null
            if (next) {
                navIntent.current = next.id
                navigate(folderPath(folderId, next.id), { replace: true })
            } else {
                navIntent.current = 'cleared'
                navigate(folderPath(folderId), { replace: true })
            }
        }
    }

    async function onRenameFolder(target, name) {
        const check = validateName(name)
        if (!check.ok) {
            return { ok: false, error: check.error }
        }
        const result = await renameFolder(target.id, check.name)
        if (result && result.error) {
            const message = errorText(result.error)
            reportError(message)
            return { ok: false, error: message }
        }
        clearError()
        changed()
        return { ok: true }
    }

    function toggleFavorites() {
        if (favoritesOnly) {
            setFavoritesOnly(false)
            return
        }
        const visible = cardsWithBody.filter((card) => card.favorite)
        setFavoritesOnly(true)
        if (active && active.favorite) {
            return
        }
        if (visible[0]) {
            navIntent.current = visible[0].id
            navigate(folderPath(folderId, visible[0].id), { replace: true })
        } else if (itemId) {
            navIntent.current = 'cleared'
            navigate(folderPath(folderId), { replace: true })
        }
    }

    function openLevel(nextFolderId) {
        navIntent.current = 'level'
        panel.closeTree()
        navigate(folderPath(nextFolderId))
    }

    function openCard(card) {
        navIntent.current = 'explicit'
        panel.closeTree()
        if (card.folder_id && card.id) {
            navigate(folderPath(card.folder_id, card.id))
        }
    }

    function openZen() {
        navigate(zenPath(folderId), active && active.id ? { state: { cardId: active.id } } : undefined)
    }

    function onCenterScroll(event) {
        const top = event.currentTarget.scrollTop
        const previous = scrollTopRef.current
        scrollTopRef.current = top
        const now = performance.now()
        if (top <= 8) {
            setDockVisible(true)
            return
        }
        if (now < dockLockUntilRef.current) {
            return
        }
        if (top > previous + 20) {
            setDockVisible(false)
            dockLockUntilRef.current = now + 180
        } else if (top < previous - 12) {
            setDockVisible(true)
            dockLockUntilRef.current = now + 180
        }
    }

    function onCenterMouseMove(event) {
        const box = event.currentTarget.getBoundingClientRect()
        if (box.bottom - event.clientY < 140) {
            setDockVisible((visible) => (visible ? visible : true))
        }
    }

    if (!folderId) {
        return (
            <div className="file-view file-view--panel" data-theme={theme}>
                <div className="state state--empty">
                    <p className="state__title">No level is open.</p>
                    <p className="state__text">Open a folder from the sidebar to see its cards.</p>
                </div>
            </div>
        )
    }

    const showCards = status === 'ready' && treeReady && shown.length > 0
    const showFilteredEmpty = status === 'ready' && treeReady && favoritesOnly && cards.length > 0 && !shown.length
    const showEmpty = status === 'ready' && treeReady && !cards.length
    const preview = editor.editing && editor.editDraft && active && editor.editDraft.id === active.id
        ? { title: editor.editDraft.title, body: editor.editDraft.body }
        : null

    return (
        <div className={`file-view file-view--panel${editor.editing ? ' file-view--editing' : ''}`} data-theme={theme} ref={rootRef}>
            <TopBar
                title={folder ? folder.name : ''}
                titleEditing={title.titleEditing}
                titleDraft={title.titleDraft}
                onTitleDraftChange={title.setTitleDraft}
                onTitleKeyDown={title.onTitleKeyDown}
                onTitleBlur={title.onTitleBlur}
                onBeginRename={folder ? title.beginTitleRename : null}
                breadcrumb={breadcrumb}
                currentInBreadcrumb
                countsText={`${plural(childFolders.length, 'folder')} · ${plural(cards.length, 'card')}`}
                treeOpen={panel.treeOpen}
                onToggleTree={() => { loadTree(); panel.toggleTree() }}
                onOpenFolder={openLevel}
                onOpenSearch={onOpenSearch}
                accountEmail={accountEmail}
                onSignOut={onSignOut}
                theme={theme}
                onToggleTheme={onToggleTheme}
                extra={favoritesOnly ? (
                    <div className="file-view__filterbar">
                        <span className="file-view__filterbar-label">
                            <HugeiconsIcon icon={StarIcon} size={14} fill="currentColor" aria-hidden="true" />
                            Favorites only ({shown.length} of {cards.length})
                        </span>
                        <button type="button" className="file-view__button" onClick={() => setFavoritesOnly(false)}>Show all cards</button>
                    </div>
                ) : null}
            />

            <div className="file-view__rest">
                <div className="file-view__columns" style={stageTop > 0 ? { '--file-stage-top': `${stageTop}px` } : undefined}>
                    <aside className="file-view__left" ref={leftRef}>
                        {shown.length ? (
                            <CardWheel cards={shown} activeIndex={shownIndex} onSelect={selectCard} onActiveClick={() => setFlipRequest((value) => value + 1)} theme={theme} />
                        ) : null}
                        <MasteryDial
                            mastered={masteredCount}
                            unmastered={unmasteredCount}
                            size={168}
                            showLabels={false}
                            hint={favoritesOnly ? 'Level total' : ''}
                            onOpen={() => navigate(statsPath(folderId))}
                            theme={theme}
                        />
                    </aside>
                    <main className="file-view__center" onScroll={onCenterScroll} onMouseMove={onCenterMouseMove}>
                        {status === 'loading' || (status === 'ready' && !treeReady && treeStatus !== 'error') ? (
                            <div className="state state--skeleton file-view__center-message" role="status">
                                <div className="state__skeleton-card" aria-hidden="true">
                                    <span className="state__skeleton-line" />
                                    <span className="state__skeleton-line state__skeleton-line--short" />
                                </div>
                                <span className="visually-hidden">Loading this level…</span>
                            </div>
                        ) : null}
                        {status === 'error' ? (
                            <div className="state state--error">
                                <p className="state__title">This level could not be loaded.</p>
                                <p className="state__text">{loadError}</p>
                                <button type="button" className="file-view__button" onClick={reload}>Try again</button>
                            </div>
                        ) : null}
                        {treeStatus === 'error' && status !== 'error' ? (
                            <div className="state state--error">
                                <p className="state__title">The tree could not be read.</p>
                                <p className="state__text">The cards stay hidden until the tree can be read.</p>
                            </div>
                        ) : null}
                        {showFilteredEmpty ? (
                            <div className="state state--filtered">
                                <p className="state__title">No favorites in this level.</p>
                                <p className="state__text">Favorites in other levels stay where they are.</p>
                                <button type="button" className="file-view__button" onClick={() => setFavoritesOnly(false)}>Show all cards</button>
                            </div>
                        ) : null}
                        {showEmpty ? (
                            <div className="state state--empty file-view__empty">
                                <EmptyCardMark />
                                <p className="state__title">This level has no cards.</p>
                                <button type="button" className="file-view__button file-view__button--primary" onClick={creator.handleCreateCard}>Create card</button>
                            </div>
                        ) : null}
                    </main>
                    <aside className="file-view__right">
                        <FavoritesRail favoriteCount={favoriteCount} filterActive={favoritesOnly} onToggleFilter={toggleFavorites} onOpenZen={openZen} theme={theme} />
                    </aside>
                </div>

                {showCards ? (
                    <ArcGallery
                        className="file-view__stage"
                        cards={shown}
                        activeIndex={shownIndex}
                        onActiveIndexChange={(index) => editor.askOrRun({ index })}
                        flipRequest={flipRequest}
                        dragEnabled={!editor.editing}
                        keysEnabled={!editor.editing}
                        face={editor.editing ? editor.editSide : undefined}
                        onFaceChange={(next) => { if (editor.editing) editor.setEditSide(next) }}
                        large={editor.editing}
                        preview={preview}
                        theme={theme}
                    />
                ) : null}

                {showCards && active && !editor.editing ? (
                    <div className="file-view__marks" style={{ '--mark-w': `${deckSize.w}px`, '--mark-h': `${deckSize.h}px` }}>
                        <MasteryMarks
                            card={active}
                            onMastery={applyMastery}
                            index={shownIndex}
                            total={shown.length}
                            onPrev={() => editor.askOrRun({ index: (shownIndex - 1 + shown.length) % shown.length })}
                            onNext={() => editor.askOrRun({ index: (shownIndex + 1) % shown.length })}
                        />
                    </div>
                ) : null}

                {editor.editorPresent && editor.editDraft ? (
                    <div className={`file-view__editor${editor.editing ? '' : ' file-view__editor--leave'}`}>
                        <EditBoard
                            title={editor.editDraft.title}
                            body={editor.editDraft.body}
                            side={editor.editSide}
                            saving={editor.editSaving}
                            error={editor.editError || editor.editProblem || null}
                            canSave={editor.editCanSave}
                            draftRestored={editor.draftRestored}
                            onTitleChange={editor.changeTitle}
                            onBodyChange={editor.changeBody}
                            onFocusTitle={() => editor.setEditSide('front')}
                            onFocusBody={() => editor.setEditSide('back')}
                            onSave={() => { editor.commitEdit() }}
                            onClose={() => editor.askOrRun('close')}
                        />
                    </div>
                ) : null}

                <Dock
                    visible={dockVisible && !editor.editing}
                    favoriteActive={Boolean(active && active.favorite)}
                    favoriteDisabled={!active || shown.length === 0}
                    onFavorite={() => { if (active) applyFavorite(active.id, !active.favorite) }}
                    onCreate={() => creator.setCreateMenuOpen((open) => !open)}
                    onEdit={() => editor.beginEdit()}
                    onDelete={() => { if (active) onRequestDelete?.({ kind: 'card', id: active.id, label: active.title, folderId }) }}
                    theme={theme}
                />
                {creator.createMenuOpen ? (
                    <CreateMenu
                        open={creator.createMenuOpen}
                        containerRef={rootRef}
                        onCreateCard={creator.handleCreateCard}
                        onCreateFolder={creator.beginCreateFolder}
                        onClose={() => creator.setCreateMenuOpen(false)}
                    />
                ) : null}
                {creator.folderPromptOpen ? (
                    <NewFolderDialog
                        name={creator.folderDraft}
                        error={creator.folderPromptError}
                        containerRef={rootRef}
                        onNameChange={(value) => { creator.setFolderDraft(value); creator.setFolderPromptError('') }}
                        onSubmit={creator.commitCreateFolder}
                        onClose={creator.closeFolderPrompt}
                    />
                ) : null}
                {editor.unsaved ? (
                    <UnsavedDialog title={editor.editDraft && editor.editDraft.title} problem={editor.editProblem} canSave={editor.editCanSave} containerRef={rootRef} onChoice={editor.confirmUnsaved} />
                ) : null}
            </div>

            {panel.treeOn ? (
                <FileTree
                    open={panel.treeOpen}
                    folders={tree.folders}
                    cards={tree.cards}
                    currentCardId={active ? active.id : ''}
                    onOpenFolder={(next) => openLevel(next.id)}
                    onOpenCard={openCard}
                    onDeleteFolder={(next) => {
                        panel.closeTree()
                        onRequestDelete?.({ kind: 'folder', id: next.id, label: next.name, isRoot: false, parentId: next.parent_id })
                    }}
                    onRenameFolder={onRenameFolder}
                    onClose={panel.closeTree}
                    containerRef={rootRef}
                />
            ) : null}
            <div className="visually-hidden" aria-live="polite" aria-atomic="true">{announcement}</div>
        </div>
    )
}
