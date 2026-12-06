// Creating a card or a folder in the current level.

import { useState } from 'react'
import { createCard, createFolder } from './fileActions.js'
import { errorText } from './treeHelpers.js'
import { validateName } from './validation.js'

export function useCreateItem({
    folderId,
    pendingEditId,
    reportError,
    clearError,
    changed,
    onCardCreated,
}) {
    const [createMenuOpen, setCreateMenuOpen] = useState(false)
    const [folderPromptOpen, setFolderPromptOpen] = useState(false)
    const [folderDraft, setFolderDraft] = useState('')
    const [folderPromptError, setFolderPromptError] = useState('')

    async function handleCreateCard() {
        if (!folderId) {
            return
        }
        setCreateMenuOpen(false)
        const result = await createCard(folderId)
        if (result && result.error) {
            reportError(errorText(result.error))
            return
        }
        if (!result || !result.card) {
            reportError('The card could not be created.')
            return
        }
        clearError()
        pendingEditId.current = result.card.id
        onCardCreated?.()
        changed()
    }

    function beginCreateFolder() {
        setCreateMenuOpen(false)
        setFolderDraft('')
        setFolderPromptError('')
        setFolderPromptOpen(true)
    }

    async function commitCreateFolder() {
        if (!folderId) {
            return false
        }
        const check = validateName(folderDraft)
        if (!check.ok) {
            setFolderPromptError(check.error)
            return false
        }
        const result = await createFolder(folderId, check.name)
        if (result && result.error) {
            const message = errorText(result.error)
            setFolderPromptError(message)
            reportError(message)
            return false
        }
        setFolderPromptOpen(false)
        setFolderDraft('')
        setFolderPromptError('')
        clearError()
        changed()
        return true
    }

    function closeFolderPrompt() {
        setFolderPromptOpen(false)
    }

    return {
        createMenuOpen,
        setCreateMenuOpen,
        folderPromptOpen,
        folderDraft,
        setFolderDraft,
        folderPromptError,
        setFolderPromptError,
        handleCreateCard,
        beginCreateFolder,
        commitCreateFolder,
        closeFolderPrompt,
    }
}
