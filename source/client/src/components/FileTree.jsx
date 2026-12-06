// The whole file tree, drawn in a panel that slides in from the left.
// Folders open immediately on click, support collapse/expand, and provide
// explicit rename/delete actions without a double-click delay.

import { useEffect, useMemo, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    ArrowDown01Icon,
    ArrowRight01Icon,
    Delete02Icon,
    Edit02Icon,
    Folder01Icon,
    Note01Icon,
    StarIcon,
} from '@hugeicons/core-free-icons'
import { plural } from '../views/treeHelpers.js'
import Overlay from './Overlay.jsx'
import './FileTree.css'

export function visibleTreeRows(folders, cards, collapsedIds = new Set()) {
    const folderList = Array.isArray(folders) ? folders : []
    const cardList = Array.isArray(cards) ? cards : []
    const childFolders = new Map()
    for (const folder of folderList) {
        const key = folder.parent_id || ''
        const list = childFolders.get(key) || []
        list.push(folder)
        childFolders.set(key, list)
    }
    for (const list of childFolders.values()) {
        list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
    }
    const cardsByFolder = new Map()
    for (const card of cardList) {
        const key = card.folder_id || ''
        const list = cardsByFolder.get(key) || []
        list.push(card)
        cardsByFolder.set(key, list)
    }
    const rows = []
    function walk(parentId, depth) {
        const here = childFolders.get(parentId) || []
        for (const folder of here) {
            const ownCards = cardsByFolder.get(folder.id) || []
            const subFolders = childFolders.get(folder.id) || []
            const hasChildren = ownCards.length > 0 || subFolders.length > 0
            const collapsed = collapsedIds.has(folder.id)
            rows.push({ kind: 'folder', depth, folder, hasChildren, collapsed })
            if (!collapsed) {
                for (const card of ownCards) {
                    rows.push({ kind: 'card', depth: depth + 1, card })
                }
                walk(folder.id, depth + 1)
            }
        }
    }
    walk('', 0)
    return rows
}

export default function FileTree({
    open = false,
    folders = [],
    cards = [],
    currentCardId = '',
    onOpenFolder,
    onOpenCard,
    onDeleteFolder,
    onRenameFolder,
    onClose,
    containerRef = null,
}) {
    const [renamingId, setRenamingId] = useState(null)
    const [draft, setDraft] = useState('')
    const [renameError, setRenameError] = useState('')
    const [collapsedIds, setCollapsedIds] = useState(() => new Set())
    const skipSave = useRef(false)
    const inputRef = useRef(null)
    const listRef = useRef(null)

    const rows = useMemo(
        () => visibleTreeRows(folders, cards, collapsedIds),
        [folders, cards, collapsedIds],
    )
    const favoriteTotal = (Array.isArray(cards) ? cards : []).filter((card) => card.favorite).length

    useEffect(() => {
        if (!open) {
            return
        }
        const timer = window.setTimeout(() => {
            const current = listRef.current?.querySelector('.file-tree__item--current')
            if (current && typeof current.scrollIntoView === 'function') {
                current.scrollIntoView({ block: 'nearest' })
            }
        }, 40)
        return () => window.clearTimeout(timer)
    }, [open, currentCardId])

    function toggleCollapse(folderId) {
        setCollapsedIds((prev) => {
            const next = new Set(prev)
            if (next.has(folderId)) {
                next.delete(folderId)
            } else {
                next.add(folderId)
            }
            return next
        })
    }

    function beginRename(folder) {
        skipSave.current = false
        setRenameError('')
        setDraft(folder.name || '')
        setRenamingId(folder.id)
    }

    async function commitRename(folder) {
        if (skipSave.current) {
            skipSave.current = false
            return
        }
        const result = await onRenameFolder?.(folder, draft)
        if (result && result.ok === false) {
            setRenameError(result.error || 'The folder could not be renamed.')
            inputRef.current?.focus()
            return
        }
        skipSave.current = true
        setRenamingId(null)
        setRenameError('')
    }

    function cancelEditing() {
        skipSave.current = true
        setRenamingId(null)
        setRenameError('')
    }

    return (
        <Overlay
            active
            id="file-tree"
            layerClassName={`file-tree${open ? ' file-tree--open' : ''}`}
            panelClassName="file-tree__panel"
            scrimClassName="file-tree__scrim"
            inertContainer={containerRef}
            label="File tree"
            onDismiss={onClose}
            onEscape={onClose}
        >
            <div className="file-tree__heading">
                <h2 className="file-tree__title">Files</h2>
                <button type="button" className="file-tree__close" onClick={() => onClose?.()}>
                    Close
                </button>
            </div>
            <p className="file-tree__favorites">{plural(favoriteTotal, 'favorite')}</p>
            <ul className="file-tree__list" ref={listRef}>
                {rows.map((row) => {
                    if (row.kind === 'folder') {
                        const folder = row.folder
                        const renaming = renamingId === folder.id
                        return (
                            <li key={folder.id} style={{ '--tree-depth': row.depth }}>
                                <div className="file-tree__row">
                                    {row.hasChildren ? (
                                        <button
                                            type="button"
                                            className="file-tree__toggle"
                                            aria-expanded={!row.collapsed}
                                            aria-label={`${row.collapsed ? 'Expand' : 'Collapse'} ${folder.name}`}
                                            onClick={() => toggleCollapse(folder.id)}
                                        >
                                            <HugeiconsIcon
                                                icon={row.collapsed ? ArrowRight01Icon : ArrowDown01Icon}
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        </button>
                                    ) : (
                                        <span className="file-tree__toggle-spacer" aria-hidden="true" />
                                    )}
                                    {renaming ? (
                                        <input
                                            ref={inputRef}
                                            className="file-tree__rename"
                                            autoFocus
                                            aria-label={`Rename ${folder.name}`}
                                            value={draft}
                                            onChange={(event) => {
                                                setDraft(event.target.value)
                                                setRenameError('')
                                            }}
                                            onKeyDown={(event) => {
                                                event.stopPropagation()
                                                if (event.key === 'Escape') {
                                                    event.preventDefault()
                                                    cancelEditing()
                                                }
                                                if (event.key === 'Enter') {
                                                    if (event.isComposing || event.keyCode === 229) {
                                                        return
                                                    }
                                                    event.preventDefault()
                                                    event.currentTarget.blur()
                                                }
                                            }}
                                            onBlur={() => commitRename(folder)}
                                        />
                                    ) : (
                                        <button
                                            type="button"
                                            className="file-tree__item"
                                            onClick={() => onOpenFolder?.(folder)}
                                            onDoubleClick={() => beginRename(folder)}
                                        >
                                            <HugeiconsIcon icon={Folder01Icon} size={16} aria-hidden="true" />
                                            <span>{folder.name}</span>
                                        </button>
                                    )}
                                    {onRenameFolder && !renaming ? (
                                        <button
                                            type="button"
                                            className="file-tree__action"
                                            aria-label={`Rename ${folder.name}`}
                                            title={`Rename ${folder.name}`}
                                            onClick={() => beginRename(folder)}
                                        >
                                            <HugeiconsIcon icon={Edit02Icon} size={14} aria-hidden="true" />
                                        </button>
                                    ) : null}
                                    {onDeleteFolder && folder.parent_id && !renaming ? (
                                        <button
                                            type="button"
                                            className="file-tree__delete"
                                            aria-label={`Delete ${folder.name}`}
                                            title={`Delete ${folder.name}`}
                                            onClick={() => onDeleteFolder?.(folder)}
                                        >
                                            <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
                                        </button>
                                    ) : null}
                                </div>
                                {renaming && renameError ? (
                                    <p className="file-tree__rename-error" role="alert">{renameError}</p>
                                ) : null}
                            </li>
                        )
                    }
                    const card = row.card
                    const current = card.id === currentCardId
                    return (
                        <li key={card.id} style={{ '--tree-depth': row.depth }}>
                            <div className="file-tree__row">
                                <span className="file-tree__toggle-spacer" aria-hidden="true" />
                                <button
                                    type="button"
                                    className={`file-tree__item${current ? ' file-tree__item--current' : ''}`}
                                    aria-current={current ? 'true' : undefined}
                                    onClick={() => onOpenCard?.(card)}
                                >
                                    <HugeiconsIcon icon={Note01Icon} size={16} aria-hidden="true" />
                                    <span>{card.title || 'Untitled'}</span>
                                    {card.favorite ? (
                                        <span className="file-tree__star">
                                            <HugeiconsIcon icon={StarIcon} size={14} fill="currentColor" aria-hidden="true" />
                                        </span>
                                    ) : null}
                                </button>
                            </div>
                        </li>
                    )
                })}
            </ul>
        </Overlay>
    )
}
