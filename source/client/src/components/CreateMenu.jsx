// The create menu of the dock, hosted on the shared Overlay stack.

import { useRef } from 'react'
import Overlay from './Overlay.jsx'

export default function CreateMenu({
    open = true,
    onCreateCard,
    onCreateFolder,
    onClose,
    containerRef = null,
}) {
    const menuRef = useRef(null)

    function onKeyDown(event) {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
            return
        }
        const buttons = menuRef.current
            ? Array.from(menuRef.current.querySelectorAll('button[role="menuitem"]'))
            : []
        if (!buttons.length) {
            return
        }
        event.preventDefault()
        const index = buttons.indexOf(document.activeElement)
        const step = event.key === 'ArrowDown' ? 1 : -1
        const next = index < 0 ? 0 : (index + step + buttons.length) % buttons.length
        buttons[next].focus()
    }

    return (
        <Overlay
            active={open}
            id="create-menu"
            layerClassName="file-view__menu-layer"
            panelClassName="file-view__create-menu"
            scrimClassName="file-view__menu-scrim"
            label="Create"
            initialFocus="button"
            restoreSelector=".dock__button[aria-label=&quot;Create&quot;]"
            inertContainer={containerRef}
            onDismiss={onClose}
            onEscape={onClose}
            onKeyDown={onKeyDown}
        >
            <div ref={menuRef} role="menu" aria-label="Create">
                <button
                    type="button"
                    role="menuitem"
                    className="file-view__create-item"
                    onClick={onCreateCard}
                >
                    Create card
                </button>
                <button
                    type="button"
                    role="menuitem"
                    className="file-view__create-item"
                    onClick={onCreateFolder}
                >
                    Create folder
                </button>
            </div>
        </Overlay>
    )
}
