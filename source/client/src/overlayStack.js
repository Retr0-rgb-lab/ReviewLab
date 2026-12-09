// The stack of open overlays, and the focus trap they share.
//
// The stack answers one question for the views: is a modal open? The trap
// keeps Tab inside the panel and gives the focus back when the panel closes.

import { useEffect, useRef } from 'react'

const stack = []

export function pushOverlay(id) {
    const entry = { id }
    stack.push(entry)
    let removed = false
    return () => {
        if (removed) {
            return
        }
        removed = true
        const index = stack.lastIndexOf(entry)
        if (index >= 0) {
            stack.splice(index, 1)
        }
    }
}

export function isOverlayOpen() {
    return stack.length > 0
}

// Does a view still own this key press? The focus trap takes Escape in the
// capture phase and marks it with preventDefault. The browser runs the
// microtasks before the bubble phase, so React can already have closed the
// overlay and emptied the stack by the time a view handler on window reads
// it. A press that an overlay took never belongs to the view.
export function viewOwnsKey(event) {
    return !event?.defaultPrevented && !isOverlayOpen()
}

export function topOverlayId() {
    return stack.length ? stack[stack.length - 1].id : null
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useFocusTrap({ active, panelRef, initialFocus = null, fallbackFocus = null, restoreFocus = null, restoreSelector = null, onEscape = null }) {
    const options = useRef({ initialFocus, fallbackFocus, restoreFocus, restoreSelector, onEscape })
    options.current = { initialFocus, fallbackFocus, restoreFocus, restoreSelector, onEscape }

    useEffect(() => {
        if (!active) {
            return undefined
        }
        const panel = panelRef.current
        const previous = document.activeElement
        const { initialFocus: first, fallbackFocus: fallback, restoreFocus: restore, restoreSelector: selector, onEscape: escape } = options.current

        let target = panel
        if (panel && first) {
            const candidates = Array.from(panel.querySelectorAll(first)).filter((element) => !element.disabled)
            if (candidates.length) {
                target = candidates[0]
            } else if (fallback) {
                const fallbacks = Array.from(panel.querySelectorAll(fallback)).filter((element) => !element.disabled)
                if (fallbacks.length) {
                    target = fallbacks[0]
                }
            }
        }
        if (target && typeof target.focus === 'function') {
            requestAnimationFrame(() => target.focus())
        }

        function onKeyDown(event) {
            if (event.key === 'Escape') {
                const target = event.target
                const typing = target instanceof HTMLElement
                    && target.closest('input, textarea, [contenteditable="true"]')
                if (escape && !typing) {
                    event.preventDefault()
                    escape()
                }
                return
            }
            if (event.key !== 'Tab' || !panel) {
                return
            }
            const list = Array.from(panel.querySelectorAll(FOCUSABLE))
                .filter((element) => element.offsetParent !== null || element === document.activeElement)
            const first = list[0]
            const last = list[list.length - 1]
            if (!first) {
                event.preventDefault()
                panel.focus()
                return
            }
            const inside = panel.contains(document.activeElement)
            if (event.shiftKey) {
                if (!inside || document.activeElement === first) {
                    event.preventDefault()
                    last.focus()
                }
            } else if (!inside || document.activeElement === last) {
                event.preventDefault()
                first.focus()
            }
        }

        document.addEventListener('keydown', onKeyDown, true)
        return () => {
            document.removeEventListener('keydown', onKeyDown, true)
            // The background is still inert when this cleanup runs, so the
            // focus goes back one frame later, after the inert is removed.
            requestAnimationFrame(() => {
                let back = null
                if (selector) {
                    back = document.querySelector(selector)
                }
                if (!back) {
                    back = previous && previous.isConnected && previous !== document.body
                        ? previous
                        : (restore && restore.current ? restore.current : null)
                }
                if (back && typeof back.focus === 'function') {
                    back.focus()
                }
            })
        }
    }, [active, panelRef])
}
