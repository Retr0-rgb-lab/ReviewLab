// The small window that asks for the name of a new folder.

import Overlay from './Overlay.jsx'

export default function NewFolderDialog({
    name,
    error,
    containerRef = null,
    onNameChange,
    onSubmit,
    onClose,
}) {
    return (
        <Overlay
            active
            id="new-folder"
            layerClassName="file-view__prompt-layer"
            panelClassName="file-view__prompt"
            label="New folder"
            initialFocus="[data-overlay-initial-focus]"
            inertContainer={containerRef}
            onDismiss={onClose}
            onEscape={onClose}
        >
                <h2 className="file-view__prompt-title">New folder</h2>
                <input
                    className="file-view__prompt-input"
                    data-overlay-initial-focus
                    aria-label="Folder name"
                    value={name}
                    onChange={(event) => onNameChange?.(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            if (event.isComposing || event.keyCode === 229) {
                                return
                            }
                            event.preventDefault()
                            onSubmit?.()
                        }
                        if (event.key === 'Escape') {
                            event.preventDefault()
                            onClose?.()
                        }
                    }}
                />
                {error ? (
                    <p className="file-view__prompt-error" role="alert">{error}</p>
                ) : null}
                <div className="file-view__prompt-actions">
                    <button type="button" className="file-view__button" onClick={onClose}>
                        Cancel
                    </button>
                    <button type="button" className="file-view__button file-view__button--primary" onClick={onSubmit}>
                        Create
                    </button>
                </div>
        </Overlay>
    )
}
