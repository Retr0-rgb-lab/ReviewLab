// The editor of one card: the draft, the face, the unsaved question,
// session-scoped draft recovery, and diff-aware saving.

import { useEffect, useRef, useState } from 'react'
import { registerPendingCommit } from '../pendingCommit.js'
import { renameCard, updateCardBody } from './fileActions.js'
import { errorText } from './treeHelpers.js'
import { draftProblem, validateBody, validateTitle } from './validation.js'

const DRAFT_KEY_PREFIX = 'reviewlab.draft.'

function readSessionDraft(cardId) {
    if (!cardId || typeof window === 'undefined') return null
    try {
        const raw = window.sessionStorage.getItem(`${DRAFT_KEY_PREFIX}${cardId}`)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed.title === 'string' && typeof parsed.body === 'string') {
            return parsed
        }
    } catch {}
    return null
}

function writeSessionDraft(cardId, title, body) {
    if (!cardId || typeof window === 'undefined') return
    try {
        window.sessionStorage.setItem(`${DRAFT_KEY_PREFIX}${cardId}`, JSON.stringify({ title, body }))
    } catch {}
}

function clearSessionDraft(cardId) {
    if (!cardId || typeof window === 'undefined') return
    try {
        window.sessionStorage.removeItem(`${DRAFT_KEY_PREFIX}${cardId}`)
    } catch {}
}

export function useCardEditor({
    active,
    activeIndex,
    cardCount,
    selectCard,
    reportError,
    clearError,
    changed,
}) {
    const [editing, setEditing] = useState(false)
    const [editorPresent, setEditorPresent] = useState(false)
    const [editDraft, setEditDraft] = useState(null)
    const [editSide, setEditSide] = useState('front')
    const [editError, setEditError] = useState('')
    const [editSaving, setEditSaving] = useState(false)
    const [unsaved, setUnsaved] = useState(null)
    const [draftRestored, setDraftRestored] = useState(false)

    const savedEdit = useRef(null)
    const editorLeaveTimer = useRef(null)

    function editBaseline() {
        if (savedEdit.current && active && savedEdit.current.id === active.id) {
            return savedEdit.current
        }
        if (!active) {
            return { title: '', body: '' }
        }
        return { title: active.title, body: active.body || '' }
    }

    function editDirty() {
        if (!editing || !editDraft || !active || editDraft.id !== active.id) {
            return false
        }
        const base = editBaseline()
        return editDraft.title !== base.title || editDraft.body !== base.body
    }

    function editProblem() {
        if (!editDraft || !editDirty()) {
            return ''
        }
        return draftProblem(editDraft)
    }

    function editCanSave() {
        if (!editDirty() || editSaving || !editDraft) {
            return false
        }
        return draftProblem(editDraft) === ''
    }

    useEffect(() => {
        if (editing && editDraft) {
            window.clearTimeout(editorLeaveTimer.current)
            setEditorPresent(true)
            return undefined
        }
        editorLeaveTimer.current = window.setTimeout(() => setEditorPresent(false), 220)
        return () => window.clearTimeout(editorLeaveTimer.current)
    }, [editing, editDraft])

    function beginEdit() {
        if (!active) {
            return
        }
        const base = { id: active.id, title: active.title, body: active.body || '' }
        savedEdit.current = base
        const restored = readSessionDraft(active.id)
        if (restored && (restored.title !== base.title || restored.body !== base.body)) {
            setEditDraft({ id: active.id, title: restored.title, body: restored.body })
            setDraftRestored(true)
        } else {
            setEditDraft(base)
            setDraftRestored(false)
        }
        setEditSide('front')
        setEditError('')
        setUnsaved(null)
        setEditing(true)
    }

    useEffect(() => {
        if (!editing || !active) {
            return
        }
        setEditDraft((current) => {
            if (current && current.id === active.id) {
                return current
            }
            const base = { id: active.id, title: active.title, body: active.body || '' }
            savedEdit.current = base
            const restored = readSessionDraft(active.id)
            if (restored && (restored.title !== base.title || restored.body !== base.body)) {
                setDraftRestored(true)
                return { id: active.id, title: restored.title, body: restored.body }
            }
            setDraftRestored(false)
            return base
        })
    }, [editing, active])

    async function saveCard(id, values) {
        const base = editBaseline()
        const titleChanged = values.title !== base.title
        const bodyChanged = values.body !== base.body

        if (titleChanged) {
            const renamed = await renameCard(id, values.title)
            if (renamed && renamed.error) {
                reportError(errorText(renamed.error))
                return { error: renamed.error }
            }
            if (savedEdit.current && savedEdit.current.id === id) {
                savedEdit.current = { ...savedEdit.current, title: values.title }
            }
        }

        if (bodyChanged) {
            const bodyResult = await updateCardBody(id, values.body)
            if (bodyResult && bodyResult.error) {
                reportError(errorText(bodyResult.error))
                return { error: bodyResult.error }
            }
            if (savedEdit.current && savedEdit.current.id === id) {
                savedEdit.current = { ...savedEdit.current, body: values.body }
            }
        }

        clearSessionDraft(id)
        setDraftRestored(false)
        clearError()
        changed()
        return {}
    }

    async function commitEdit() {
        if (!editDraft) {
            return false
        }
        const titleCheck = validateTitle(editDraft.title)
        if (!titleCheck.ok) {
            setEditError(titleCheck.error)
            return false
        }
        const bodyCheck = validateBody(editDraft.body)
        if (!bodyCheck.ok) {
            setEditError(bodyCheck.error)
            return false
        }
        const title = titleCheck.value
        setEditSaving(true)
        const result = await saveCard(editDraft.id, { title, body: bodyCheck.value })
        setEditSaving(false)
        if (result && result.error) {
            setEditError(typeof result.error === 'string' ? result.error : errorText(result.error, 'Something went wrong.'))
            return false
        }
        const base = { id: editDraft.id, title, body: bodyCheck.value }
        savedEdit.current = base
        setEditDraft(base)
        setEditError('')
        return true
    }

    function finishClose() {
        if (editDraft?.id) {
            clearSessionDraft(editDraft.id)
        }
        setDraftRestored(false)
        setUnsaved(null)
        setEditError('')
        setEditing(false)
    }

    function switchCard(index) {
        if (editDraft?.id) {
            clearSessionDraft(editDraft.id)
        }
        setDraftRestored(false)
        setEditSide('front')
        setEditError('')
        setUnsaved(null)
        selectCard(index)
    }

    function askOrRun(action) {
        if (editDirty()) {
            setUnsaved(action)
            return
        }
        if (action === 'close') {
            finishClose()
            return
        }
        switchCard(action.index)
    }

    async function confirmUnsaved(choice) {
        const action = unsaved
        if (!action) {
            return
        }
        if (choice === 'cancel') {
            setUnsaved(null)
            return
        }
        if (choice === 'save') {
            const ok = await commitEdit()
            if (!ok) {
                return
            }
        }
        if (action === 'close') {
            finishClose()
            return
        }
        switchCard(action.index)
    }

    useEffect(() => {
        if (!editing) {
            return undefined
        }
        const onKeyDown = (event) => {
            const target = event.target
            const typing = target instanceof HTMLElement
                && target.closest('input, textarea, [contenteditable="true"]')
            if (event.key === 'Escape') {
                if (unsaved) {
                    event.preventDefault()
                    setUnsaved(null)
                    return
                }
                if (typing) {
                    event.preventDefault()
                    target.blur()
                    return
                }
                event.preventDefault()
                askOrRun('close')
                return
            }
            if (typing || unsaved) {
                return
            }
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault()
                if (!cardCount) {
                    return
                }
                const direction = event.key === 'ArrowRight' ? 1 : -1
                const index = (activeIndex + direction + cardCount) % cardCount
                askOrRun({ index })
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [editing, unsaved, cardCount, activeIndex, editDraft, active])

    const pendingCommit = useRef(null)
    pendingCommit.current = async () => {
        if (!editing) {
            return { ok: true }
        }
        if (!editDirty()) {
            return { ok: true }
        }
        const problem = draftProblem(editDraft)
        if (problem) {
            return { ok: false, message: problem }
        }
        const saved = await commitEdit()
        return saved ? { ok: true } : { ok: false, message: 'The change cannot be saved.' }
    }

    useEffect(() => {
        if (!editing) {
            return undefined
        }
        return registerPendingCommit(() => pendingCommit.current())
    }, [editing])

    function changeTitle(value) {
        setEditError('')
        setDraftRestored(false)
        setEditDraft((current) => {
            if (!current) return current
            writeSessionDraft(current.id, value, current.body)
            return { ...current, title: value }
        })
    }

    function changeBody(value) {
        setEditError('')
        setDraftRestored(false)
        setEditDraft((current) => {
            if (!current) return current
            writeSessionDraft(current.id, current.title, value)
            return { ...current, body: value }
        })
    }

    return {
        editing,
        setEditing,
        editorPresent,
        editDraft,
        editSide,
        setEditSide,
        editError,
        editSaving,
        unsaved,
        draftRestored,
        editProblem: editProblem(),
        editCanSave: editCanSave(),
        changeTitle,
        changeBody,
        beginEdit,
        commitEdit,
        askOrRun,
        confirmUnsaved,
    }
}
