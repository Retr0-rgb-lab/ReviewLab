// One modal: the scrim, the panel, the focus trap and the inert background.
// The five overlays of the application share this shape.

import { useEffect, useRef } from 'react'
import { pushOverlay, useFocusTrap } from '../overlayStack.js'

export default function Overlay({
    active = false,
    id,
    layerClassName,
    panelClassName,
    scrimClassName = null,
    inertContainer = null,
    initialFocus = null,
    fallbackFocus = null,
    restoreFocus = null,
    restoreSelector = null,
    label = null,
    labelledBy = null,
    onDismiss = null,
    onEscape = null,
    onKeyDown = null,
    dismissOnOutside = true,
    children,
}) {
    const panelRef = useRef(null)
    useFocusTrap({ active, panelRef, initialFocus, fallbackFocus, restoreFocus, restoreSelector, onEscape })

    useEffect(() => {
        if (!active) {
            return undefined
        }
        return pushOverlay(id)
    }, [active, id])

    useEffect(() => {
        if (!active || !inertContainer) {
            return undefined
        }
        const container = inertContainer.current || inertContainer
        if (!container) {
            return undefined
        }
        const panel = panelRef.current
        const touched = []
        for (const child of container.children) {
            if (panel && child.contains(panel)) {
                continue
            }
            if (!child.inert) {
                child.inert = true
                touched.push(child)
            }
        }
        return () => {
            for (const element of touched) {
                element.inert = false
            }
        }
    }, [active, inertContainer])

    if (!active) {
        return null
    }

    return (
        <div
            className={layerClassName}
            onMouseDown={dismissOnOutside
                ? (event) => {
                    if (event.target === event.currentTarget) {
                        onDismiss?.()
                    }
                }
                : undefined}
        >
            <div
                className={scrimClassName || `${layerClassName}__scrim`}
                aria-hidden="true"
                onClick={dismissOnOutside ? () => onDismiss?.() : undefined}
            />
            <div
                ref={panelRef}
                className={panelClassName}
                role="dialog"
                aria-modal="true"
                aria-label={labelledBy ? undefined : label || undefined}
                aria-labelledby={labelledBy || undefined}
                tabIndex={-1}
                onKeyDown={onKeyDown || undefined}
            >
                {children}
            </div>
        </div>
    )
}
