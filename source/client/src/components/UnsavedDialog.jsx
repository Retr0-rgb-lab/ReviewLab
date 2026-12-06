// The question shown when a card still has unsaved edits.

import Overlay from './Overlay.jsx'

export default function UnsavedDialog({ title, problem, canSave, containerRef = null, onChoice }) {
    const name = (title && title.trim()) || 'this card'
    return (
        <Overlay
            active
            id="unsaved"
            layerClassName="file-view__prompt-layer"
            panelClassName="file-view__prompt"
            labelledBy="unsaved-title"
            initialFocus="[data-overlay-initial-focus]"
            fallbackFocus="[data-overlay-initial-focus-fallback]"
            restoreSelector=".edit-board input"
            inertContainer={containerRef}
            onDismiss={() => onChoice?.('cancel')}
            onEscape={() => onChoice?.('cancel')}
        >
                <h2 id="unsaved-title" className="file-view__prompt-title">
                    {`Save changes to “${name}”?`}
                </h2>
                {problem ? (
                    <p className="file-view__prompt-error" role="alert">{problem}</p>
                ) : null}
                <div className="file-view__prompt-actions">
                    <button type="button" className="file-view__button" data-overlay-initial-focus-fallback onClick={() => onChoice?.('cancel')}>
                        Cancel
                    </button>
                    <button type="button" className="file-view__button" onClick={() => onChoice?.('discard')}>
                        Discard
                    </button>
                    <button
                        type="button"
                        className="file-view__button file-view__button--primary"
                        data-overlay-initial-focus
                        disabled={!canSave}
                        onClick={() => onChoice?.('save')}
                    >
                        Save
                    </button>
                </div>
        </Overlay>
    )
}
