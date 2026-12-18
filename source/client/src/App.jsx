// The application root. It owns the router, the global theme, the search
// layer and the delete confirmation that the three views share.
//
// Every read goes through levelActions.js, every write through fileActions.js.
//
// There are three views. The address patterns live in views/routes.js.
// The theme switch belongs to the top bar of every view, so the application
// hands the switch to the views instead of drawing it in a sidebar.

import { Component, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
    useLocation,
    useNavigate,
    useParams,
} from 'react-router-dom'

import AppShell, { shellOverlay } from './components/AppShell.jsx'
import Overlay from './components/Overlay.jsx'
import SearchPalette from './components/SearchPalette.jsx'
import { isOverlayOpen } from './overlayStack.js'
import FileView from './views/FileView.jsx'
import AuthView from './views/AuthView.jsx'
import { currentSession, onSessionChange, signOut } from './auth.js'
import { errorText } from './views/treeHelpers.js'
import ZenView from './views/ZenView.jsx'
import StatsView from './views/StatsView.jsx'
import { deleteCard, deleteFolder, removalConfirmText } from './views/fileActions.js'
import { fetchDeleteImpact } from './views/levelActions.js'
import { getRoot, loadLevel, loadRoot, loadTree, resetDataStore, setReporter, subscribe, useTree } from './dataStore.js'
import {
    FOLDER_ITEM_PATTERN,
    FOLDER_PATTERN,
    STATS_PATTERN,
    ZEN_ITEM_PATTERN,
    ZEN_PATTERN,
    folderPath,
    parseFolderId,
    zenPath,
} from './views/routes.js'
import { isSearchShortcut, openSearchResult, searchRows } from './views/searchActions.js'
import { runPendingCommit } from './pendingCommit.js'

const THEME_STORAGE_KEY = 'reviewlab.theme'

// Keeps a broken layer from taking the whole application down.
class LayerBoundary extends Component {
    constructor(props) {
        super(props)
        this.state = { failed: false }
    }

    static getDerivedStateFromError() {
        return { failed: true }
    }

    render() {
        if (this.state.failed) {
            return <p className="state__message">This layer could not be shown.</p>
        }
        return this.props.children
    }
}

export function readStoredTheme() {
    try {
        return window.localStorage.getItem(THEME_STORAGE_KEY) === 'Dark' ? 'Dark' : 'White'
    } catch (error) {
        return 'White'
    }
}

function storeTheme(theme) {
    try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
        // The theme is only a preference, so a blocked storage is not an error.
    }
}

function removalSentence(folderCount, cardCount, kind) {
    return removalConfirmText(folderCount, cardCount, kind)
}

// The root of the tree. The application opens on the oldest card of the root
// folder, so the tree is never an empty level on the screen.
function RootRoute() {
    const [state, setState] = useState({ status: 'loading', root: null, firstCardId: null, message: '' })

    useEffect(() => {
        let cancelled = false

        async function load() {
            const result = await loadRoot()
            if (cancelled) {
                return
            }
            if (!result || result.status !== 'ready' || !result.folder) {
                setState({
                    status: 'empty',
                    root: null,
                    firstCardId: null,
                    message: result && result.error ? errorText(result.error) : '',
                })
                return
            }
            const level = await loadLevel(result.folder.id)
            if (cancelled) {
                return
            }
            const cards = (level && level.cards) || []
            const firstCardId = cards.length > 0 ? cards[0].id : null
            setState({ status: 'ready', root: result.folder, firstCardId, message: '' })
        }

        load()
        return () => {
            cancelled = true
        }
    }, [])

    if (state.status === 'loading') {
        return (
            <div className="state state--skeleton" role="status">
                <div className="state__skeleton-card" aria-hidden="true">
                    <span className="state__skeleton-line" />
                    <span className="state__skeleton-line state__skeleton-line--short" />
                </div>
                <span className="visually-hidden">Loading the tree…</span>
            </div>
        )
    }
    if (state.status === 'empty') {
        return (
            <div className="state state--empty">
                <p className="state__title">There is no root folder yet.</p>
                <p className="state__text">
                    {state.message || 'The tree starts with one outer folder. Add it in the database, then reload this page.'}
                </p>
            </div>
        )
    }

    const target = state.firstCardId
        ? folderPath(state.root.id, state.firstCardId)
        : folderPath(state.root.id)
    return <Navigate to={target} replace />
}

// The file view of one level. The item of the address may be missing, then
// the view picks the card of the level itself.
function FileRoute(props) {
    const { folderId, itemId } = useParams()
    return (
        <FileView
            folderId={folderId}
            itemId={itemId}
            theme={props.theme}
            accountEmail={props.accountEmail}
            onOpenSearch={props.onOpenSearch}
            onRequestDelete={props.onRequestDelete}
            onSignOut={props.onSignOut}
            onToggleTheme={props.onToggleTheme}
        />
    )
}

// The zen mode of one level. The item of the address is optional, the mode
// can open without a card.
function ZenRoute(props) {
    const { folderId, itemId } = useParams()
    return (
        <ZenView
            folderId={folderId}
            itemId={itemId}
            theme={props.theme}
            onOpenSearch={props.onOpenSearch}
            onToggleTheme={props.onToggleTheme}
        />
    )
}

function StatsRoute(props) {
    const { folderId } = useParams()
    return (
        <StatsView
            folderId={folderId}
            theme={props.theme}
            accountEmail={props.accountEmail}
            onOpenSearch={props.onOpenSearch}
            onSignOut={props.onSignOut}
            onToggleTheme={props.onToggleTheme}
        />
    )
}

function ReviewLab({ session, theme, onToggleTheme }) {
    const navigate = useNavigate()
    const [error, setError] = useState('')
    const tree = useTree()
    const rootSnap = useSyncExternalStore(subscribe, getRoot, getRoot)
    const [searchOpen, setSearchOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [pendingDelete, setPendingDelete] = useState(null)
    const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false))
    const appRootRef = useRef(null)
    const shellRef = useRef(null)

    // The folder of the current address, whatever view is on the screen.
    const location = useLocation()
    const currentFolderId = parseFolderId(location.pathname)

    useEffect(() => {
        setReporter(setError)
        loadRoot()
    }, [])

    useEffect(() => {
        const goOnline = () => setOffline(false)
        const goOffline = () => setOffline(true)
        window.addEventListener('online', goOnline)
        window.addEventListener('offline', goOffline)
        return () => {
            window.removeEventListener('online', goOnline)
            window.removeEventListener('offline', goOffline)
        }
    }, [])

    const openSearch = useCallback(() => {
        loadTree()
        setSearchOpen(true)
        setQuery('')
    }, [])

    const closeSearch = useCallback(() => {
        setSearchOpen(false)
    }, [])

    const cancelDelete = useCallback(() => {
        setPendingDelete(null)
    }, [])

    const clearError = useCallback(() => {
        setError('')
    }, [])

    const handleSignOut = useCallback(async () => {
        const result = await signOut()
        if (result.error) {
            setError(result.error.message)
        }
    }, [])

    // The shortcut and the escape key belong to the whole application. While
    // the delete confirmation is open, the escape key cancels the delete and
    // the shortcut does nothing.
    useEffect(() => {
        function onKeyDown(event) {
            if (isSearchShortcut(event, { confirmOpen: Boolean(pendingDelete) })) {
                event.preventDefault()
                if (searchOpen) {
                    closeSearch()
                    return
                }
                if (isOverlayOpen()) {
                    return
                }
                // The specification: a change that is being edited is saved
                // before the search opens. An invalid change keeps the search
                // closed and shows the reason.
                runPendingCommit().then((outcome) => {
                    if (!outcome.ok) {
                        setError(outcome.message || 'The change cannot be saved.')
                        return
                    }
                    openSearch()
                })
                return
            }
            if (event.key === 'Escape') {
                if (pendingDelete) {
                    event.preventDefault()
                    cancelDelete()
                    return
                }
                if (searchOpen) {
                    event.preventDefault()
                    closeSearch()
                }
            }
        }

        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [pendingDelete, searchOpen, openSearch, closeSearch, cancelDelete])

    // The rows of the whole tree. The search layer does the matching and the
    // grouping, the application only opens the row that was chosen.
    const rows = useMemo(() => searchRows(tree), [tree])

    const confirmSearchResult = useCallback((row) => {
        closeSearch()
        const target = openSearchResult(row)
        if (!target) {
            return
        }
        if (target.target === 'folder') {
            navigate(folderPath(target.folderId))
            return
        }
        navigate(zenPath(target.folderId, target.cardId))
    }, [navigate, closeSearch])

    // The root folder of the tree. The delete confirmation needs it, so it is
    // found before the callbacks that read it.
    const rootFolderId = rootSnap.folder ? rootSnap.folder.id : null

    // The counts of the confirmation come from the server, so they always
    // match what a delete would really remove.
    const requestDelete = useCallback(async (payload) => {
        closeSearch()
        let folderCount = 0
        let cardCount = 0

        if (payload.kind === 'folder') {
            let impact = null
            try {
                impact = await fetchDeleteImpact(payload.id)
            } catch (caught) {
                setError(caught && caught.message ? caught.message : 'The delete could not be prepared.')
                return
            }
            if (!impact || impact.error) {
                setError(errorText(impact && impact.error, 'The delete could not be prepared.'))
                return
            }
            folderCount = Number(impact.folderCount) || 0
            cardCount = Number(impact.cardCount) || 0
        } else {
            // The picked card counts itself.
            cardCount = 1
        }

        setPendingDelete({
            ...payload,
            folderCount,
            cardCount,
            text: removalSentence(folderCount, cardCount, payload.kind),
        })
    }, [closeSearch])

    const confirmDelete = useCallback(async () => {
        if (!pendingDelete) {
            return
        }
        const { kind, id, isRoot, parentId } = pendingDelete
        const result = kind === 'folder'
            ? await deleteFolder(id, Boolean(isRoot) || id === rootFolderId)
            : await deleteCard(id)
        if (!result || result.error) {
            setError(errorText(result && result.error, 'The item could not be deleted.'))
            return
        }

        setPendingDelete(null)
        setError('')
        const refreshId = kind === 'folder' ? (parentId || currentFolderId) : currentFolderId
        if (refreshId) {
            loadLevel(refreshId, { force: true, touchTree: true })
        }
        loadTree({ force: true })
        if (kind === 'folder' && id === currentFolderId && parentId) {
            navigate(folderPath(parentId))
        }
    }, [pendingDelete, currentFolderId, rootFolderId, navigate])

    const shared = {
        theme,
        accountEmail: session.user?.email || '',
        onOpenSearch: openSearch,
        onRequestDelete: requestDelete,
        onSignOut: handleSignOut,
        onToggleTheme,
    }

    const searchPalette = (
        <SearchPalette
            open={searchOpen}
            rows={rows}
            containerRef={shellRef}
            onQueryChange={setQuery}
            onConfirm={confirmSearchResult}
            onClose={closeSearch}
        />
    )

    const overlay = shellOverlay({
        open: searchOpen,
        children: searchPalette,
    })

    const deleteDialog = (
        <Overlay
            active={Boolean(pendingDelete)}
            id="delete"
            layerClassName="confirm-layer"
            panelClassName="confirm-dialog"
            labelledBy="confirm-dialog-title"
            initialFocus="[data-overlay-initial-focus]"
            restoreSelector=".dock__button[aria-label=&quot;Delete&quot;]"
            inertContainer={appRootRef}
            onDismiss={cancelDelete}
            onEscape={cancelDelete}
        >
            <h2 className="confirm-dialog__title" id="confirm-dialog-title">
                Delete {pendingDelete && pendingDelete.kind === 'folder' ? 'folder' : 'card'}
                {pendingDelete && pendingDelete.label ? ` “${pendingDelete.label}”` : ''}?
            </h2>
            <p className="confirm-dialog__text">{pendingDelete ? pendingDelete.text : ''}</p>
            <div className="confirm-dialog__actions">
                <button type="button" className="confirm-dialog__button" data-overlay-initial-focus onClick={cancelDelete}>
                    Cancel
                </button>
                <button type="button" className="confirm-dialog__button confirm-dialog__button--danger" onClick={confirmDelete}>
                    Delete
                </button>
            </div>
        </Overlay>
    )

    return (
        <div className={`app-root app-root--${theme === 'Dark' ? 'dark' : 'white'}`} data-theme={theme} ref={appRootRef}>
            <AppShell overlay={<LayerBoundary>{overlay}</LayerBoundary>} containerRef={shellRef}>
                {offline ? (
                    <div className="app-offline" role="status">
                        <span>You are offline. Showing cached cards; changes need a connection.</span>
                    </div>
                ) : null}
                {error ? (
                    <div className="app-error" role="alert">
                        <span className="app-error__message">{error}</span>
                        <button type="button" className="app-error__dismiss" onClick={clearError} aria-label="Dismiss the message">
                            Dismiss
                        </button>
                    </div>
                ) : null}
                <Routes>
                    <Route path="/" element={<RootRoute />} />
                    <Route path={FOLDER_PATTERN} element={<FileRoute {...shared} />} />
                    <Route path={FOLDER_ITEM_PATTERN} element={<FileRoute {...shared} />} />
                    <Route path={ZEN_PATTERN} element={<ZenRoute {...shared} />} />
                    <Route path={ZEN_ITEM_PATTERN} element={<ZenRoute {...shared} />} />
                    <Route path={STATS_PATTERN} element={<StatsRoute {...shared} />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </AppShell>
            {deleteDialog}
        </div>
    )
}

export default function App() {
    const [theme, setTheme] = useState(readStoredTheme)
    // undefined while the stored session is being read, then the session or
    // null. The workspace is only shown with a session: the database refuses
    // anonymous calls, and each account sees only its own tree.
    const [session, setSession] = useState(undefined)

    useEffect(() => {
        storeTheme(theme)
    }, [theme])

    const toggleTheme = useCallback(() => {
        setTheme((current) => (current === 'Dark' ? 'White' : 'Dark'))
    }, [])

    useEffect(() => {
        let cancelled = false
        currentSession().then((restored) => {
            if (!cancelled) {
                setSession((current) => (current === undefined ? restored : current))
            }
        })
        const unsubscribe = onSessionChange((next) => {
            setSession((current) => {
                const currentId = current && current.user ? current.user.id : null
                const nextId = next && next.user ? next.user.id : null
                if (current !== undefined && currentId !== nextId) {
                    // A different account, or none: forget the cached tree and
                    // reset the URL to / so the next account opens on its own root.
                    resetDataStore()
                    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
                        window.history.replaceState(null, '', '/')
                    }
                }
                return next
            })
        })
        return () => {
            cancelled = true
            unsubscribe()
        }
    }, [])

    if (session === undefined) {
        return (
            <div className={`app-root app-root--${theme === 'Dark' ? 'dark' : 'white'}`} data-theme={theme}>
                <div className="state state--skeleton" role="status">
                    <div className="state__skeleton-card" aria-hidden="true">
                        <span className="state__skeleton-line" />
                        <span className="state__skeleton-line state__skeleton-line--short" />
                    </div>
                    <span className="visually-hidden">Loading…</span>
                </div>
            </div>
        )
    }
    if (!session) {
        return (
            <div className={`app-root app-root--${theme === 'Dark' ? 'dark' : 'white'}`} data-theme={theme}>
                <AuthView theme={theme} onToggleTheme={toggleTheme} />
            </div>
        )
    }
    return (
        <BrowserRouter>
            <ReviewLab key={session.user.id} session={session} theme={theme} onToggleTheme={toggleTheme} />
        </BrowserRouter>
    )
}
