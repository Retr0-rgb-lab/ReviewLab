// Search layer: a palette in the middle of the screen above the current view.
// Highlights matched terms in names and body snippets, and keeps focus on the
// combobox input while aria-activedescendant tracks the active row.

import { useEffect, useMemo, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, Folder01Icon, Note01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import {
    bodySnippet,
    flattenSearchGroups,
    groupSearchResults,
    highlightParts,
    moveSelection,
    pathLabel,
} from '../views/searchActions.js'
import Overlay from './Overlay.jsx'
import './SearchPalette.css'

export function rowName(item) {
    if (!item) {
        return ''
    }
    if (item.kind === 'folder') {
        return item.name ?? ''
    }
    if (item.kind === 'card') {
        return item.title ?? ''
    }
    return item.title ?? item.name ?? ''
}

export function rowPath(item) {
    if (!item) {
        return ''
    }
    if (typeof item.path === 'string' && item.path !== '') {
        return item.path
    }
    try {
        const label = pathLabel(item, item.ancestors ?? [])
        return typeof label === 'string' ? label : ''
    } catch (error) {
        return ''
    }
}

export function rowIcon(item) {
    return item?.kind === 'folder' ? Folder01Icon : Note01Icon
}

function HighlightedText({ text, query }) {
    const parts = highlightParts(text, query)
    return parts.map((part, idx) => (part.match ? (
        <mark className="search-layer__mark" key={idx}>{part.text}</mark>
    ) : (
        <span key={idx}>{part.text}</span>
    )))
}

export default function SearchPalette({
    open = false,
    rows = [],
    containerRef = null,
    onQueryChange,
    onConfirm,
    onClose,
}) {
    const [query, setQuery] = useState('')
    const [selectedIndex, setSelectedIndex] = useState(0)
    const inputRef = useRef(null)

    const groups = useMemo(
        () => groupSearchResults(rows, query, new Date()),
        [rows, query],
    )

    const rendered = useMemo(() => {
        const out = []
        let index = 0
        for (const group of groups) {
            const items = group.items || []
            if (items.length === 0) {
                continue
            }
            out.push({
                label: group.label,
                rows: items.map((item) => ({ item, index: index++ })),
            })
        }
        return out
    }, [groups])

    const rowCount = rendered.reduce((sum, group) => sum + group.rows.length, 0)

    useEffect(() => {
        if (!open) {
            return
        }
        setQuery('')
        setSelectedIndex(0)
        onQueryChange?.('')
    }, [open, onQueryChange])

    useEffect(() => {
        const row = document.querySelector('.search-layer__row--selected')
        if (row && typeof row.scrollIntoView === 'function') {
            row.scrollIntoView({ block: 'nearest' })
        }
    }, [selectedIndex, rendered])

    function changeQuery(next) {
        setQuery(next)
        setSelectedIndex(0)
        onQueryChange?.(next)
    }

    function move(direction) {
        setSelectedIndex((current) => moveSelection(current, direction, rowCount))
    }

    function confirm() {
        const items = flattenSearchGroups(groups)
        const item = items[selectedIndex]
        if (!item) {
            return
        }
        onConfirm?.(item)
    }

    function onKeyDown(event) {
        if (event.key === 'ArrowDown') {
            event.preventDefault()
            event.stopPropagation()
            move(1)
            return
        }
        if (event.key === 'ArrowUp') {
            event.preventDefault()
            event.stopPropagation()
            move(-1)
            return
        }
        if (event.key === 'Enter') {
            event.preventDefault()
            event.stopPropagation()
            confirm()
        }
    }

    return (
        <Overlay
            active={open}
            id="search"
            layerClassName="search-layer"
            panelClassName="search-layer__panel"
            label="Search"
            initialFocus="[data-overlay-initial-focus]"
            inertContainer={containerRef}
            onDismiss={onClose}
            onKeyDown={onKeyDown}
        >
            <div className="search-layer__bar">
                <HugeiconsIcon icon={Search01Icon} size={18} color="currentColor" aria-hidden="true" />
                <input
                    ref={inputRef}
                    className="search-layer__input"
                    type="text"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls="search-results"
                    aria-activedescendant={rowCount ? `search-row-${selectedIndex}` : undefined}
                    aria-label="Search folders and cards"
                    placeholder="Search folders and cards"
                    data-overlay-initial-focus
                    value={query}
                    onChange={(event) => changeQuery(event.target.value)}
                />
                <button
                    type="button"
                    className="search-layer__close"
                    aria-label="Close search"
                    onClick={() => onClose?.()}
                >
                    <HugeiconsIcon icon={Cancel01Icon} size={16} color="currentColor" aria-hidden="true" />
                </button>
            </div>

            {rowCount === 0 ? (
                <p className="search-layer__empty">No results</p>
            ) : (
                <ul className="search-layer__groups" id="search-results" role="listbox" aria-label="Search results">
                    {rendered.map((group) => (
                        <li className="search-layer__group" key={group.label} role="group" aria-label={group.label}>
                            <p className="search-layer__group-label">{group.label}</p>
                            <ul className="search-layer__rows" role="presentation">
                                {group.rows.map((row) => {
                                    const snippet = row.item.kind === 'card' ? bodySnippet(row.item.body, query) : ''
                                    return (
                                        <li key={`${row.item.kind}-${row.item.id}`} role="presentation">
                                            <button
                                                type="button"
                                                role="option"
                                                tabIndex={-1}
                                                id={`search-row-${row.index}`}
                                                className={`search-layer__row${row.index === selectedIndex ? ' search-layer__row--selected' : ''}`}
                                                aria-selected={row.index === selectedIndex}
                                                onClick={() => {
                                                    setSelectedIndex(row.index)
                                                    onConfirm?.(row.item)
                                                }}
                                            >
                                                <div className="search-layer__row-main">
                                                    <HugeiconsIcon
                                                        icon={rowIcon(row.item)}
                                                        size={18}
                                                        color="currentColor"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="search-layer__name">
                                                        <HighlightedText text={rowName(row.item)} query={query} />
                                                    </span>
                                                    {rowPath(row.item) ? (
                                                        <span className="search-layer__path">{rowPath(row.item)}</span>
                                                    ) : null}
                                                </div>
                                                {snippet ? (
                                                    <span className="search-layer__snippet">
                                                        <HighlightedText text={snippet} query={query} />
                                                    </span>
                                                ) : null}
                                            </button>
                                        </li>
                                    )
                                })}
                            </ul>
                        </li>
                    ))}
                </ul>
            )}
        </Overlay>
    )
}
