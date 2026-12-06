// Card wheel: the stack of small cards on the left of the screen.
//
// The cards lie on an arc and the one in the middle of the arc is the card
// in focus. The wheel tracks pointer velocity, applies a selection hysteresis
// deadzone to prevent boundary jitter, and releases pointer capture reliably.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Note01Icon } from '@hugeicons/core-free-icons'
import './CardWheel.css'

const ROW_H = 52
const TILT = 6
const CURVE = 1
const FADE = 0.08
const MIN_OPACITY = 0.72
const SHIFT_X = 72
const DRAG_THRESHOLD = 4
const REPORT_DEADZONE = 0.62
const WHEEL_HISTORY_MS = 90

const STATUS_LABEL = {
    mastered: 'Mastered',
    unmastered: 'Not mastered',
    unmarked: 'Not marked',
}

function wrap(index, count) {
    if (count <= 0) return 0
    return ((index % count) + count) % count
}

function masteryState(mastery) {
    if (mastery === 'mastered') return 'mastered'
    if (mastery === 'unmastered') return 'unmastered'
    return 'unmarked'
}

export default function CardWheel({
    cards = [],
    activeIndex = 0,
    onSelect = null,
    onActiveClick = null,
    theme = 'White',
    className = '',
}) {
    const count = cards.length
    const [pos, setPos] = useState(() => wrap(activeIndex, count))
    const [dragging, setDragging] = useState(false)

    const wheelRef = useRef(null)
    const posRef = useRef(pos)
    const activeRef = useRef(activeIndex)
    const dragRef = useRef(null)
    const dragMovedRef = useRef(false)
    const reportedRef = useRef(null)
    const reportedPosRef = useRef(wrap(activeIndex, count))
    const onSelectRef = useRef(onSelect)
    const onActiveClickRef = useRef(onActiveClick)

    onSelectRef.current = onSelect
    onActiveClickRef.current = onActiveClick
    posRef.current = pos

    useEffect(() => {
        activeRef.current = activeIndex
        if (dragRef.current) return
        const next = wrap(activeIndex, count)
        posRef.current = next
        reportedPosRef.current = next
        setPos(next)
    }, [activeIndex, count])

    const report = useCallback((index) => {
        if (reportedRef.current === index) return
        reportedRef.current = index
        onSelectRef.current?.(index)
    }, [])

    const step = useCallback((direction) => {
        if (count <= 0) return
        const current = wrap(activeRef.current, count)
        report(wrap(current + direction, count))
    }, [count, report])

    useEffect(() => {
        const node = wheelRef.current
        if (!node) return
        let accumulated = 0
        let timer = null

        function onWheel(event) {
            if (count <= 0) return
            event.preventDefault()
            const delta = event.deltaMode === 1 ? event.deltaY * 24 : event.deltaY
            accumulated += delta
            if (timer) clearTimeout(timer)
            timer = setTimeout(() => {
                accumulated = 0
            }, 140)
            if (Math.abs(accumulated) < ROW_H) return
            const direction = accumulated > 0 ? 1 : -1
            accumulated -= direction * ROW_H
            step(direction)
        }

        node.addEventListener('wheel', onWheel, { passive: false })
        return () => {
            node.removeEventListener('wheel', onWheel)
            if (timer) clearTimeout(timer)
        }
    }, [count, step])

    function handlePointerDown(event) {
        if (count === 0 || event.button !== 0) return
        dragRef.current = {
            pointerId: event.pointerId,
            y: event.clientY,
            pos: posRef.current,
            hist: [{ t: performance.now(), y: event.clientY }],
        }
        dragMovedRef.current = false
    }

    function handlePointerMove(event) {
        const drag = dragRef.current
        if (!drag || drag.pointerId !== event.pointerId) return
        const dy = event.clientY - drag.y
        if (!dragMovedRef.current) {
            if (Math.abs(dy) <= DRAG_THRESHOLD) return
            dragMovedRef.current = true
            setDragging(true)
            try {
                wheelRef.current?.setPointerCapture?.(event.pointerId)
            } catch {}
        }
        const now = performance.now()
        drag.hist.push({ t: now, y: event.clientY })
        while (drag.hist.length > 2 && now - drag.hist[0].t > WHEEL_HISTORY_MS) {
            drag.hist.shift()
        }
        const next = drag.pos - dy / ROW_H
        posRef.current = next
        setPos(next)
        if (Math.abs(next - reportedPosRef.current) >= REPORT_DEADZONE) {
            const targetIndex = wrap(Math.round(next), count)
            reportedPosRef.current = Math.round(next)
            report(targetIndex)
        }
    }

    function handlePointerEnd(event) {
        const drag = dragRef.current
        if (!drag || (event && drag.pointerId !== event.pointerId)) return
        dragRef.current = null
        try {
            if (wheelRef.current?.hasPointerCapture?.(drag.pointerId)) {
                wheelRef.current.releasePointerCapture(drag.pointerId)
            }
        } catch {}
        setDragging(false)
        if (!dragMovedRef.current) return

        // Project momentum along release velocity (1 to 3 cards max).
        let momentumSteps = 0
        if (drag.hist.length >= 2) {
            const first = drag.hist[0]
            const last = drag.hist[drag.hist.length - 1]
            const dt = last.t - first.t
            if (dt > 0 && performance.now() - last.t < WHEEL_HISTORY_MS) {
                const vy = (last.y - first.y) / dt
                if (Math.abs(vy) > 0.35) {
                    const projected = Math.round((-vy * 140) / ROW_H)
                    momentumSteps = Math.max(-3, Math.min(3, projected))
                }
            }
        }
        const snapped = wrap(Math.round(posRef.current) + momentumSteps, count)
        if (snapped !== wrap(activeRef.current, count)) {
            report(snapped)
        }
        posRef.current = snapped
        reportedPosRef.current = snapped
        setPos(snapped)
    }

    function handleKeyDown(event) {
        let direction = 0
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
            direction = 1
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
            direction = -1
        } else {
            return
        }
        event.preventDefault()
        event.stopPropagation()
        step(direction)
    }

    function handleCardClick(index) {
        if (dragMovedRef.current) return
        if (index === wrap(activeRef.current, count)) {
            onActiveClickRef.current?.()
            return
        }
        report(index)
    }

    const layout = useMemo(() => {
        if (count === 0) return []
        const tiltRad = (TILT * Math.PI) / 180
        const radius = ROW_H / tiltRad
        return cards.map((card, index) => {
            let distance = index - pos
            distance = ((distance % count) + count) % count
            if (distance > count / 2) distance -= count
            const angle = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, distance * tiltRad))
            const y = radius * Math.sin(angle)
            const x = -radius * (1 - Math.cos(angle)) * CURVE
            const rotation = (angle * 180) / Math.PI
            const opacity = Math.max(MIN_OPACITY, 1 - Math.abs(distance) * FADE)
            return { index, x, y, rotation, opacity }
        })
    }, [cards, count, pos])

    const current = wrap(activeIndex, count)

    return (
        <div
            ref={wheelRef}
            className={`card-wheel${className ? ` ${className}` : ''}${dragging ? ' card-wheel--dragging' : ''}`}
            data-theme={theme}
            role="listbox"
            aria-label="Cards"
            tabIndex={0}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            onKeyDown={handleKeyDown}
        >
            {layout.map((entry) => {
                const card = cards[entry.index]
                const state = masteryState(card?.mastery)
                const selected = entry.index === current
                return (
                    <div
                        key={card?.id ?? entry.index}
                        role="option"
                        aria-selected={selected}
                        className={`card-wheel__card${selected ? ' card-wheel__card--active' : ''}`}
                        style={{
                            transform: `translate(${(entry.x + SHIFT_X).toFixed(2)}px, calc(${entry.y.toFixed(2)}px - 50%)) rotate(${entry.rotation.toFixed(3)}deg)`,
                            opacity: entry.opacity.toFixed(3),
                        }}
                        onClick={() => handleCardClick(entry.index)}
                    >
                        <span className="card-wheel__icon" aria-hidden="true">
                            <HugeiconsIcon icon={Note01Icon} size={16} color="currentColor" />
                        </span>
                        <span className="card-wheel__title">{card?.title ?? ''}</span>
                        <span
                            className={`card-wheel__status card-wheel__status--${state}`}
                            role="img"
                            aria-label={STATUS_LABEL[state]}
                        />
                    </div>
                )
            })}
        </div>
    )
}
