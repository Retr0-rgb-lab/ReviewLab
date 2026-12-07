// EditBoard: the warm-paper panel that edits the title and the body of one card.
// Features a Google Material Design 3 (M3 Expressive) pill formatting toolbar
// with underline, bold, italic, strikethrough, bullet/numbered lists, and clear formatting.

import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    LeftToRightListBulletIcon,
    LeftToRightListNumberIcon,
    RemoveFormattingIcon,
    TextBoldIcon,
    TextItalicIcon,
    TextStrikethroughIcon,
    TextUnderlineIcon,
} from '@hugeicons/core-free-icons'
import {
    clearFormatting,
    detectActiveMarks,
    toggleBulletList,
    toggleNumberedList,
    toggleWrap,
} from '../views/editFormatting.js'
import WarmTooltip, { WarmTooltipGroup } from './react-bits/WarmTooltip.jsx'
import './EditBoard.css'

export default function EditBoard({
    title = '',
    body = '',
    side = 'front',
    saving = false,
    error = null,
    canSave = false,
    draftRestored = false,
    onTitleChange,
    onBodyChange,
    onFocusTitle,
    onFocusBody,
    onSave,
    onClose,
}) {
    const titleId = useId()
    const bodyId = useId()
    const bodyRef = useRef(null)
    const toolbarRef = useRef(null)
    const selectionRef = useRef(null)
    const pendingCaret = useRef(null)
    const text = typeof body === 'string' ? body : ''
    const titleText = typeof title === 'string' ? title : ''
    const [selection, setSelection] = useState({ start: text.length, end: text.length })

    const activeMarks = useMemo(
        () => detectActiveMarks(text, selection.start, selection.end),
        [text, selection.start, selection.end],
    )

    // The body is controlled, so the caret is put back after the parent
    // sends the string the toolbar just wrote. A later, different string
    // drops that request instead of moving the caret.
    useLayoutEffect(() => {
        const caret = pendingCaret.current
        if (!caret) return
        pendingCaret.current = null
        if (caret.value !== text) return
        placeCaret(caret.start, caret.end)
    }, [text])

    const rememberSelection = () => {
        const field = bodyRef.current
        if (!field || typeof field.selectionStart !== 'number') return
        const range = { start: field.selectionStart, end: field.selectionEnd }
        selectionRef.current = range
        setSelection((prev) => (prev.start === range.start && prev.end === range.end ? prev : range))
    }

    const readRange = () => {
        const field = bodyRef.current
        if (field && document.activeElement === field && typeof field.selectionStart === 'number') {
            return { start: field.selectionStart, end: field.selectionEnd }
        }
        if (selectionRef.current) return selectionRef.current
        return { start: text.length, end: text.length }
    }

    const placeCaret = (start, end) => {
        const field = bodyRef.current
        const range = { start, end }
        selectionRef.current = range
        setSelection(range)
        if (!field) return
        field.focus({ preventScroll: true })
        const max = field.value.length
        field.setSelectionRange(Math.min(start, max), Math.min(end, max))
    }

    const commitBody = (next, start, end) => {
        const range = { start, end }
        selectionRef.current = range
        setSelection(range)
        if (next === text) {
            placeCaret(start, end)
            return
        }
        pendingCaret.current = { start, end, value: next }
        onBodyChange?.(next)
    }

    const applyAction = (fn) => {
        const range = readRange()
        const next = fn(text, range.start, range.end)
        commitBody(next.value, next.start, next.end)
    }

    const onBold = () => applyAction((v, s, e) => toggleWrap(v, s, e, '**', '**'))
    const onItalic = () => applyAction((v, s, e) => toggleWrap(v, s, e, '*', '*'))
    const onUnderline = () => applyAction((v, s, e) => toggleWrap(v, s, e, '__', '__'))
    const onStrike = () => applyAction((v, s, e) => toggleWrap(v, s, e, '~~', '~~'))
    const onList = () => applyAction(toggleBulletList)
    const onNumberedList = () => applyAction(toggleNumberedList)
    const onClearFormatting = () => applyAction(clearFormatting)

    // The toolbar must not take the caret. The range is stored first, while
    // the body still has it. A mouse press is cancelled so the highlight stays.
    const keepCaret = (event) => {
        rememberSelection()
        if (event.pointerType === 'mouse') event.preventDefault()
    }

    const onToolbarKeyDown = (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
            return
        }
        const buttons = toolbarRef.current
            ? Array.from(toolbarRef.current.querySelectorAll('.md-toolbar__btn'))
            : []
        if (!buttons.length) {
            return
        }
        const current = buttons.indexOf(document.activeElement)
        if (current < 0) {
            return
        }
        event.preventDefault()
        const step = event.key === 'ArrowRight' ? 1 : -1
        const next = (current + step + buttons.length) % buttons.length
        buttons[next].focus()
    }

    return (
        <section className="edit-board" aria-label="Edit card">
            <div className="edit-board__bar">
                {draftRestored ? (
                    <p className="edit-board__draft-note">Unsaved draft restored.</p>
                ) : null}
                <button
                    type="button"
                    className="edit-board__close"
                    aria-label="Close"
                    onClick={() => onClose?.()}
                >
                    ×
                </button>
            </div>

            <div className="edit-board__field">
                <label className="edit-board__label" htmlFor={titleId}>Title</label>
                <input
                    id={titleId}
                    className={`edit-board__input${side === 'front' ? ' edit-board__input--current' : ''}`}
                    type="text"
                    value={titleText}
                    onChange={(event) => onTitleChange?.(event.target.value)}
                    onFocus={() => onFocusTitle?.()}
                />
                <p className="edit-board__hint">Front of the card.</p>
            </div>

            <div className="edit-board__field edit-board__field--body">
                <label className="edit-board__label" htmlFor={bodyId}>Body</label>
                <WarmTooltipGroup>
                    <div
                        ref={toolbarRef}
                        className="md-toolbar"
                        role="toolbar"
                        aria-label="Text formatting"
                        onKeyDown={onToolbarKeyDown}
                    >
                        <div className="md-toolbar__group" role="group" aria-label="Text style">
                            <WarmTooltip content="Bold (Ctrl+B)" side="top">
                                <button
                                    type="button"
                                    className="md-toolbar__btn"
                                    aria-label="Bold"
                                    aria-pressed={activeMarks.bold}
                                    onPointerDown={keepCaret}
                                    onClick={onBold}
                                >
                                    <HugeiconsIcon icon={TextBoldIcon} size={18} strokeWidth={2} color="currentColor" aria-hidden="true" />
                                </button>
                            </WarmTooltip>
                            <WarmTooltip content="Italic (Ctrl+I)" side="top">
                                <button
                                    type="button"
                                    className="md-toolbar__btn"
                                    aria-label="Italic"
                                    aria-pressed={activeMarks.italic}
                                    onPointerDown={keepCaret}
                                    onClick={onItalic}
                                >
                                    <HugeiconsIcon icon={TextItalicIcon} size={18} strokeWidth={2} color="currentColor" aria-hidden="true" />
                                </button>
                            </WarmTooltip>
                            <WarmTooltip content="Underline (Ctrl+U)" side="top">
                                <button
                                    type="button"
                                    className="md-toolbar__btn"
                                    aria-label="Underline"
                                    aria-pressed={activeMarks.underline}
                                    onPointerDown={keepCaret}
                                    onClick={onUnderline}
                                >
                                    <HugeiconsIcon icon={TextUnderlineIcon} size={18} strokeWidth={2} color="currentColor" aria-hidden="true" />
                                </button>
                            </WarmTooltip>
                            <WarmTooltip content="Strikethrough (Ctrl+Shift+X)" side="top">
                                <button
                                    type="button"
                                    className="md-toolbar__btn"
                                    aria-label="Strikethrough"
                                    aria-pressed={activeMarks.strike}
                                    onPointerDown={keepCaret}
                                    onClick={onStrike}
                                >
                                    <HugeiconsIcon icon={TextStrikethroughIcon} size={18} strokeWidth={2} color="currentColor" aria-hidden="true" />
                                </button>
                            </WarmTooltip>
                        </div>

                        <span className="md-toolbar__divider" role="separator" aria-orientation="vertical" />

                        <div className="md-toolbar__group" role="group" aria-label="Lists">
                            <WarmTooltip content="Bullet list (Ctrl+Shift+L)" side="top">
                                <button
                                    type="button"
                                    className="md-toolbar__btn"
                                    aria-label="Bullet list"
                                    aria-pressed={activeMarks.bullet}
                                    onPointerDown={keepCaret}
                                    onClick={onList}
                                >
                                    <HugeiconsIcon icon={LeftToRightListBulletIcon} size={18} strokeWidth={2} color="currentColor" aria-hidden="true" />
                                </button>
                            </WarmTooltip>
                            <WarmTooltip content="Numbered list (Ctrl+Shift+O)" side="top">
                                <button
                                    type="button"
                                    className="md-toolbar__btn"
                                    aria-label="Numbered list"
                                    aria-pressed={activeMarks.numbered}
                                    onPointerDown={keepCaret}
                                    onClick={onNumberedList}
                                >
                                    <HugeiconsIcon icon={LeftToRightListNumberIcon} size={18} strokeWidth={2} color="currentColor" aria-hidden="true" />
                                </button>
                            </WarmTooltip>
                        </div>

                        <span className="md-toolbar__divider" role="separator" aria-orientation="vertical" />

                        <div className="md-toolbar__group" role="group" aria-label="Formatting actions">
                            <WarmTooltip content="Clear formatting (Ctrl+\)" side="top">
                                <button
                                    type="button"
                                    className="md-toolbar__btn"
                                    aria-label="Clear formatting"
                                    onPointerDown={keepCaret}
                                    onClick={onClearFormatting}
                                >
                                    <HugeiconsIcon icon={RemoveFormattingIcon} size={18} strokeWidth={2} color="currentColor" aria-hidden="true" />
                                </button>
                            </WarmTooltip>
                        </div>
                    </div>
                </WarmTooltipGroup>
                <textarea
                    ref={bodyRef}
                    id={bodyId}
                    className={`edit-board__textarea${side === 'back' ? ' edit-board__textarea--current' : ''}`}
                    value={text}
                    onChange={(event) => {
                        const field = event.target
                        if (typeof field.selectionStart === 'number') {
                            const range = { start: field.selectionStart, end: field.selectionEnd }
                            selectionRef.current = range
                            setSelection(range)
                        }
                        onBodyChange?.(field.value)
                    }}
                    onKeyDown={(event) => {
                        if (!(event.ctrlKey || event.metaKey) || event.altKey) {
                            return
                        }
                        const key = event.key.toLowerCase()
                        if (key === 'b' && !event.shiftKey) {
                            event.preventDefault()
                            onBold()
                        } else if (key === 'i' && !event.shiftKey) {
                            event.preventDefault()
                            onItalic()
                        } else if (key === 'u' && !event.shiftKey) {
                            event.preventDefault()
                            onUnderline()
                        } else if (key === 'x' && event.shiftKey) {
                            event.preventDefault()
                            onStrike()
                        } else if (key === 'l' && event.shiftKey) {
                            event.preventDefault()
                            onList()
                        } else if (key === 'o' && event.shiftKey) {
                            event.preventDefault()
                            onNumberedList()
                        } else if (event.key === '\\' && !event.shiftKey) {
                            event.preventDefault()
                            onClearFormatting()
                        }
                    }}
                    onFocus={() => onFocusBody?.()}
                    onSelect={rememberSelection}
                    onKeyUp={rememberSelection}
                    onMouseUp={rememberSelection}
                    onBlur={rememberSelection}
                />
                <p className="edit-board__hint">Back of the card. It updates as you type.</p>
            </div>

            <div className="edit-board__footer">
                <button
                    type="button"
                    className="edit-board__save"
                    disabled={!canSave || saving}
                    onClick={() => onSave?.()}
                >
                    {saving ? 'Saving…' : 'Save'}
                </button>
                {error ? (
                    <p className="edit-board__error" role="alert">{error}</p>
                ) : null}
            </div>
        </section>
    )
}
