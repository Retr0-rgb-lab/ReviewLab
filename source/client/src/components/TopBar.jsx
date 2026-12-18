// Shared top bar for the ordinary view and the statistics view.
import { HugeiconsIcon } from '@hugeicons/react'
import { Edit02Icon, LogOutIcon, Search01Icon, SidebarLeftIcon } from '@hugeicons/core-free-icons'
import './TopBar.css'

export default function TopBar({
    title = '',
    titleEditing = false,
    titleDraft = '',
    onTitleDraftChange = null,
    onTitleKeyDown = null,
    onTitleBlur = null,
    onBeginRename = null,
    breadcrumb = [],
    currentInBreadcrumb = true,
    countsText = '',
    treeOpen = false,
    onToggleTree = null,
    onOpenFolder = null,
    onOpenSearch = null,
    accountEmail = '',
    onSignOut = null,
    theme = 'White',
    onToggleTheme = null,
    divided = false,
    extra = null,
}) {
    const isDark = theme === 'Dark'

    return (
        <header className={`top-bar${divided ? ' top-bar--divided' : ''}`}>
            <button
                type="button"
                className="top-bar__sidebar"
                aria-label="Show the file tree"
                aria-expanded={treeOpen}
                onClick={onToggleTree}
            >
                <HugeiconsIcon icon={SidebarLeftIcon} size={18} color="currentColor" aria-hidden="true" />
            </button>

            <div className="top-bar__identity">
                {titleEditing ? (
                    <input
                        className="top-bar__title-input"
                        autoFocus
                        aria-label="Level name"
                        value={titleDraft}
                        onChange={(event) => onTitleDraftChange?.(event.target.value)}
                        onKeyDown={onTitleKeyDown}
                        onBlur={onTitleBlur}
                    />
                ) : (
                    <div className="top-bar__title-row">
                        <h1
                            className={`top-bar__title${onBeginRename ? ' top-bar__title--editable' : ''}`}
                            title={onBeginRename ? 'Double click to rename' : undefined}
                            onDoubleClick={onBeginRename || undefined}
                        >
                            {title}
                        </h1>
                        {onBeginRename ? (
                            <button
                                type="button"
                                className="top-bar__rename-btn"
                                aria-label="Rename folder"
                                title="Rename folder"
                                onClick={onBeginRename}
                            >
                                <HugeiconsIcon icon={Edit02Icon} size={15} color="currentColor" aria-hidden="true" />
                            </button>
                        ) : null}
                    </div>
                )}

                <p className="top-bar__meta">
                    <span className="top-bar__breadcrumb">
                        {breadcrumb.map((entry, index) => {
                            const isLast = currentInBreadcrumb && index === breadcrumb.length - 1
                            return (
                                <span className="top-bar__crumb" key={entry.id}>
                                    {!isLast ? (
                                        <button
                                            type="button"
                                            className="top-bar__crumb-link"
                                            onClick={() => onOpenFolder?.(entry.id)}
                                        >
                                            {entry.name}
                                        </button>
                                    ) : (
                                        <span className="top-bar__crumb-current" aria-current="page">{entry.name}</span>
                                    )}
                                    {(!isLast || !currentInBreadcrumb) ? (
                                        <span className="top-bar__crumb-sep" aria-hidden="true">›</span>
                                    ) : null}
                                </span>
                            )
                        })}
                        {!currentInBreadcrumb && title ? (
                            <span className="top-bar__crumb-current" aria-current="page">{title}</span>
                        ) : null}
                    </span>
                    {countsText ? (
                        <>
                            <span className="top-bar__dot" aria-hidden="true">·</span>
                            <span className="top-bar__counts">{countsText}</span>
                        </>
                    ) : null}
                </p>
            </div>

            <div className="top-bar__tools">
                <button
                    type="button"
                    className="top-bar__search"
                    aria-label="Search"
                    title="Search (Ctrl+K)"
                    onClick={() => onOpenSearch?.()}
                >
                    <HugeiconsIcon icon={Search01Icon} size={18} color="currentColor" aria-hidden="true" />
                    <span className="top-bar__search-label">Search</span>
                </button>
                <button
                    type="button"
                    className="top-bar__theme"
                    role="switch"
                    aria-checked={isDark}
                    aria-label="Dark theme"
                    title={isDark ? 'Use White theme' : 'Use Dark theme'}
                    data-dark={isDark ? 'true' : 'false'}
                    onClick={() => onToggleTheme?.()}
                >
                    <span className="top-bar__theme-knob" aria-hidden="true" />
                </button>
                {onSignOut ? (
                    <div className="top-bar__account">
                        {accountEmail ? (
                            <span className="top-bar__account-email" title={accountEmail}>
                                {accountEmail}
                            </span>
                        ) : null}
                        <button
                            type="button"
                            className="top-bar__sign-out"
                            aria-label="Sign out"
                            title={accountEmail ? `Sign out (${accountEmail})` : 'Sign out'}
                            onClick={() => onSignOut()}
                        >
                            <HugeiconsIcon icon={LogOutIcon} size={18} strokeWidth={1.5} color="currentColor" aria-hidden="true" />
                            <span className="top-bar__sign-out-label">Sign out</span>
                        </button>
                    </div>
                ) : null}
            </div>

            {extra}
        </header>
    )
}
