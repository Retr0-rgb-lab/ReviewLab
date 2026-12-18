// The one cache for the root, each level and the tree.
// Reads go out only through loadRoot, loadLevel and loadTree.
// A card write is one field, shown at once, then checked against the server.

import { useEffect, useSyncExternalStore } from 'react'
import { errorText } from './api.js'
import { clearLevelMarks, renameCard, setFavorite, setMastery, updateCardBody } from './views/fileActions.js'
import { fetchLevel, fetchRootFolder, fetchTree } from './views/levelActions.js'
import { orderLevel } from './views/treeHelpers.js'
import { validateBody, validateTitle } from './views/validation.js'

const listeners = new Set()
let reporter = () => {}

const EMPTY_LEVEL = Object.freeze({
    status: 'idle',
    folder: null,
    folders: [],
    cards: [],
    error: null,
    stale: false,
})

const EMPTY_TREE = Object.freeze({
    status: 'idle',
    folders: [],
    cards: [],
    error: null,
})

const EMPTY_ROOT = Object.freeze({
    status: 'idle',
    folder: null,
    error: null,
})

const levels = new Map()
let rootState = { seq: 0, snapshot: EMPTY_ROOT }
let treeState = { seq: 0, dirty: false, server: null, snapshot: EMPTY_TREE, inflight: null }
const tails = new Map()
const fieldSeq = new Map()

function emit() {
    for (const listener of listeners) {
        listener()
    }
}

export function subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

export function setReporter(report) {
    reporter = typeof report === 'function' ? report : () => {}
}

export function clearProblem() {
    reporter('')
}

export function reportProblem(error) {
    const text = errorText(error)
    if (text) {
        reporter(text)
    }
}

function problem(status, code, message) {
    return { status, code, message }
}

function levelEntry(folderId) {
    let entry = levels.get(folderId)
    if (!entry) {
        entry = {
            seq: 0,
            status: 'idle',
            stale: false,
            error: null,
            server: null,
            pending: {},
            snapshot: EMPTY_LEVEL,
        }
        levels.set(folderId, entry)
    }
    return entry
}

function cardsWithPending(cards, pending) {
    return (cards || []).map((card) => {
        const fields = pending[card.id]
        if (!fields) {
            return card
        }
        const next = { ...card }
        for (const [field, patch] of Object.entries(fields)) {
            next[field] = patch.value
        }
        return next
    })
}

function publishLevel(entry) {
    const server = entry.server
    const cards = orderLevel(cardsWithPending(server ? server.cards : [], entry.pending))
    entry.snapshot = {
        status: entry.status,
        folder: server ? server.folder : null,
        folders: server ? server.folders : [],
        cards,
        error: entry.error,
        stale: entry.stale,
    }
    emit()
}

function publishTree() {
    const server = treeState.server
    treeState.snapshot = server
        ? { status: treeState.snapshot.status === 'error' && !server ? 'error' : 'ready', folders: server.folders, cards: server.cards, error: null }
        : treeState.snapshot
    if (server) {
        treeState.snapshot = {
            status: 'ready',
            folders: server.folders,
            cards: server.cards,
            error: null,
        }
    }
    emit()
}

export function getRoot() {
    return rootState.snapshot
}

export function getTree() {
    return treeState.snapshot
}

export function getLevel(folderId) {
    if (!folderId) {
        return EMPTY_LEVEL
    }
    const entry = levels.get(folderId)
    return entry ? entry.snapshot : EMPTY_LEVEL
}

let rootInflight = null

export async function loadRoot() {
    if (rootState.snapshot.status === 'ready') {
        return rootState.snapshot
    }
    if (rootInflight) {
        return rootInflight
    }
    const seq = ++rootState.seq
    rootState.snapshot = { status: 'loading', folder: null, error: null }
    emit()
    rootInflight = fetchRootFolder().then((result) => {
        if (seq !== rootState.seq) {
            return rootState.snapshot
        }
        if (!result || result.error) {
            rootState.snapshot = {
                status: 'error',
                folder: null,
                error: result && result.error ? result.error : problem(404, 'NOT_FOUND', 'There is no root folder yet.'),
            }
            emit()
            return rootState.snapshot
        }
        rootState.snapshot = { status: 'ready', folder: result, error: null }
        emit()
        return rootState.snapshot
    }).finally(() => {
        rootInflight = null
    })
    return rootInflight
}

export async function loadTree({ force = false } = {}) {
    if (!force && treeState.snapshot.status === 'ready' && !treeState.dirty) {
        return treeState.snapshot
    }
    if (treeState.inflight && !force) {
        return treeState.inflight
    }
    const seq = ++treeState.seq
    const had = Boolean(treeState.server)
    if (!had) {
        treeState.snapshot = { status: 'loading', folders: [], cards: [], error: null }
        emit()
    }
    const job = fetchTree().then((result) => {
        if (seq !== treeState.seq) {
            return treeState.snapshot
        }
        treeState.inflight = null
        if (result && result.error) {
            if (had) {
                reportProblem(result.error)
            } else {
                treeState.snapshot = { status: 'error', folders: [], cards: [], error: result.error }
                emit()
            }
            return treeState.snapshot
        }
        treeState.server = { folders: result.folders || [], cards: result.cards || [] }
        treeState.dirty = false
        publishTree()
        return treeState.snapshot
    })
    treeState.inflight = job
    return job
}

function reconcile(entry, freshCards) {
    const next = {}
    for (const [cardId, fields] of Object.entries(entry.pending)) {
        const server = (freshCards || []).find((card) => card.id === cardId)
        const kept = {}
        for (const [field, patch] of Object.entries(fields)) {
            if (patch.state === 'sending') {
                kept[field] = patch
                continue
            }
            if (!server) {
                continue
            }
            if (server[field] === patch.value) {
                continue
            }
            reportProblem(problem(0, 'NOT_APPLIED', 'The change was not saved.'))
        }
        if (Object.keys(kept).length) {
            next[cardId] = kept
        }
    }
    entry.pending = next
}

export async function loadLevel(folderId, options = {}) {
    if (!folderId) {
        return EMPTY_LEVEL
    }
    const force = Boolean(options.force)
    const entry = levelEntry(folderId)
    if (!force && (entry.status === 'ready' || entry.status === 'loading') && !entry.stale) {
        return entry.snapshot
    }
    const seq = ++entry.seq
    const had = entry.status === 'ready' && entry.server
    if (had) {
        entry.stale = true
    } else {
        entry.status = 'loading'
        entry.stale = false
        entry.error = null
    }
    publishLevel(entry)
    const result = await fetchLevel(folderId)
    if (seq !== entry.seq) {
        return entry.snapshot
    }
    if (!result || result.error) {
        if (had) {
            entry.stale = false
            publishLevel(entry)
            reportProblem(result && result.error)
        } else {
            entry.status = 'error'
            entry.stale = false
            entry.error = result && result.error ? result.error : problem(500, 'REQUEST_FAILED', 'This level could not be loaded.')
            entry.server = null
            publishLevel(entry)
        }
        return entry.snapshot
    }
    reconcile(entry, result.cards || [])
    entry.server = {
        folder: result.folder,
        folders: result.folders || [],
        cards: result.cards || [],
    }
    entry.status = 'ready'
    entry.stale = false
    entry.error = null
    publishLevel(entry)
    if (options.touchTree) {
        treeState.dirty = true
        if (treeState.server && result.folder) {
            treeState.server = {
                folders: treeState.server.folders.map((folder) => (
                    folder.id === result.folder.id ? { ...folder, name: result.folder.name } : folder
                )),
                cards: treeState.server.cards,
            }
            publishTree()
        }
    }
    return entry.snapshot
}

function checkPatch(field, value) {
    if (field === 'mastery') {
        if (value !== 'unmarked' && value !== 'mastered' && value !== 'unmastered') {
            return problem(400, 'INVALID_MASTERY', 'Mastery must be unmarked, mastered or unmastered.')
        }
        return null
    }
    if (field === 'favorite') {
        if (typeof value !== 'boolean') {
            return problem(400, 'INVALID_FAVORITE', 'Favorite must be true or false.')
        }
        return null
    }
    if (field === 'title') {
        const check = validateTitle(value)
        return check.ok ? null : problem(400, 'INVALID_TITLE', check.error)
    }
    if (field === 'body') {
        const check = validateBody(value)
        return check.ok ? null : problem(400, 'INVALID_BODY', check.error)
    }
    return problem(400, 'INVALID_PATCH', 'A change must be one field.')
}

function remember(folderId, cardId, field, value, seq) {
    const entry = levelEntry(folderId)
    const fields = { ...(entry.pending[cardId] || {}) }
    fields[field] = { value, state: 'sending', seq }
    entry.pending = { ...entry.pending, [cardId]: fields }
    if (entry.status === 'idle') {
        entry.status = 'ready'
    }
    publishLevel(entry)
}

function forget(folderId, cardId, field, seq) {
    const entry = levels.get(folderId)
    if (!entry || !entry.pending[cardId] || !entry.pending[cardId][field]) {
        return
    }
    if (seq != null && entry.pending[cardId][field].seq !== seq) {
        return
    }
    const fields = { ...entry.pending[cardId] }
    delete fields[field]
    const pending = { ...entry.pending }
    if (Object.keys(fields).length) {
        pending[cardId] = fields
    } else {
        delete pending[cardId]
    }
    entry.pending = pending
    publishLevel(entry)
}

async function sendField(field, cardId, value) {
    if (field === 'mastery') {
        return setMastery(cardId, value)
    }
    if (field === 'favorite') {
        return setFavorite(cardId, value)
    }
    if (field === 'title') {
        return renameCard(cardId, value)
    }
    return updateCardBody(cardId, value)
}

function enqueue(cardId, job) {
    const previous = tails.get(cardId) || Promise.resolve()
    const next = previous.then(job, job)
    tails.set(cardId, next.then(() => {}, () => {}))
    return next
}

export function writeCard(folderId, cardId, patch) {
    const fields = Object.keys(patch || {})
    if (fields.length !== 1) {
        const error = problem(400, 'INVALID_PATCH', 'A change must be one field.')
        return Promise.resolve({ error })
    }
    const field = fields[0]
    const value = patch[field]
    const invalid = checkPatch(field, value)
    if (invalid) {
        return Promise.resolve({ error: invalid })
    }
    const key = `${cardId}:${field}`
    const seq = (fieldSeq.get(key) || 0) + 1
    fieldSeq.set(key, seq)
    remember(folderId, cardId, field, value, seq)
    return enqueue(cardId, async () => {
        const result = await sendField(field, cardId, value)
        const newer = (fieldSeq.get(key) || 0) > seq
        if (result && result.error) {
            const gone = result.error.code === 'NOT_FOUND' || result.error.status === 404
            forget(folderId, cardId, field, seq)
            if (!gone) {
                reportProblem(result.error)
            }
            return { error: result.error }
        }
        if (newer) {
            return { ok: true }
        }
        const card = result && (result.card || result.folder)
        if (card && card[field] !== value) {
            forget(folderId, cardId, field, seq)
            const error = problem(0, 'NOT_APPLIED', 'The change was not saved.')
            reportProblem(error)
            return { error }
        }
        const entry = levels.get(folderId)
        if (entry && entry.server && card) {
            entry.server = {
                ...entry.server,
                cards: entry.server.cards.map((item) => (item.id === cardId ? { ...item, ...card } : item)),
            }
        }
        const pending = entry && entry.pending[cardId] && entry.pending[cardId][field]
        if (pending) {
            pending.state = 'sent'
        }
        forget(folderId, cardId, field, seq)
        treeState.dirty = true
        clearProblem()
        await loadLevel(folderId, { force: true, touchTree: true })
        return { ok: true, card }
    })
}

// Every marked card of one level goes back to unmarked. A mark that is still
// on its way to the server must not come back after the level is cleared, so
// the pending marks of the level are dropped before the level is read again.
export async function clearMarks(folderId) {
    if (!folderId) {
        return { error: problem(400, 'NO_LEVEL', 'There is no level to clear.') }
    }
    const entry = levels.get(folderId)
    if (entry) {
        const ids = new Set(Object.keys(entry.pending))
        for (const card of entry.server?.cards || []) {
            if (card?.id) {
                ids.add(card.id)
            }
        }
        for (const cardId of ids) {
            const key = `${cardId}:mastery`
            fieldSeq.set(key, (fieldSeq.get(key) || 0) + 1)
        }
        const pending = {}
        for (const [cardId, fields] of Object.entries(entry.pending)) {
            const rest = { ...fields }
            delete rest.mastery
            if (Object.keys(rest).length) {
                pending[cardId] = rest
            }
        }
        entry.pending = pending
    }
    const result = await clearLevelMarks(folderId)
    if (result && result.error) {
        reportProblem(result.error)
        return result
    }
    treeState.dirty = true
    clearProblem()
    await loadLevel(folderId, { force: true, touchTree: true })
    return result
}

export function useLevel(folderId) {
    const snapshot = useSyncExternalStore(subscribe, () => getLevel(folderId), () => getLevel(folderId))
    useEffect(() => {
        if (folderId) {
            loadLevel(folderId)
        }
    }, [folderId])
    return snapshot
}

export function useTree() {
    return useSyncExternalStore(subscribe, getTree, getTree)
}

// Forget everything the cache holds. Called when the signed-in account
// changes, so one account's tree can never be shown to the next account on
// the same browser, even for the moment before the first load finishes.
export function resetDataStore() {
    levels.clear()
    tails.clear()
    fieldSeq.clear()
    rootState = { seq: rootState.seq + 1, snapshot: EMPTY_ROOT }
    treeState = { seq: treeState.seq + 1, dirty: false, server: null, snapshot: EMPTY_TREE, inflight: null }
    rootInflight = null
    emit()
}
