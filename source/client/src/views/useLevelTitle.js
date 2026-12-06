// Renaming the level from the name in the top bar.

import { useRef, useState } from 'react'
import { renameFolder } from './fileActions.js'
import { errorText } from './treeHelpers.js'
import { validateName } from './validation.js'

export function useLevelTitle({ folder, reportError, clearError, changed, onOpenSearch }) {
    const [titleEditing, setTitleEditing] = useState(false)
    const [titleDraft, setTitleDraft] = useState('')
    const cancelTitle = useRef(false)

    function beginTitleRename() {
        if (!folder) {
            return
        }
        cancelTitle.current = false
        setTitleDraft(folder.name)
        setTitleEditing(true)
    }

    async function commitLevelTitle() {
        if (!folder) {
            return false
        }
        const check = validateName(titleDraft)
        if (!check.ok) {
            reportError(check.error)
            return false
        }
        const result = await renameFolder(folder.id, check.name)
        if (result && result.error) {
            reportError(errorText(result.error))
            return false
        }
        setTitleEditing(false)
        clearError()
        changed()
        return true
    }

    function onTitleKeyDown(event) {
        event.stopPropagation()
        if (event.key === 'Escape') {
            event.preventDefault()
            cancelTitle.current = true
            setTitleEditing(false)
        }
        if (event.key === 'Enter') {
            if (event.isComposing || event.keyCode === 229) {
                return
            }
            event.preventDefault()
            event.currentTarget.blur()
        }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault()
            commitLevelTitle().then((saved) => {
                if (saved) {
                    onOpenSearch?.()
                }
            })
        }
    }

    async function onTitleBlur(event) {
        if (cancelTitle.current) {
            cancelTitle.current = false
            return
        }
        const saved = await commitLevelTitle()
        if (!saved) {
            event.target.focus()
        }
    }

    return {
        titleEditing,
        titleDraft,
        setTitleDraft,
        beginTitleRename,
        onTitleKeyDown,
        onTitleBlur,
    }
}
