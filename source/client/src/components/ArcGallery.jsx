// Arc gallery: the card browser that the ordinary view and the zen mode share.
// One card stands in front. The cards behind fan up and to the right.
// Pointer drag uses motion values with interruptible springs and velocity
// continuity, and disambiguates vertical scrolling on long card backs.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { StarIcon, Tick02Icon, MultiplicationSignIcon } from '@hugeicons/core-free-icons'
import FlipCard from './react-bits/FlipCard.jsx'
import EmptyCardMark from './EmptyCardMark.jsx'
import { renderCardBody } from '../views/cardBody.jsx'
import './ArcGallery.css'

const SLOP = { fine: 5, coarse: 10 }
const DRAG_COMMIT = 56
const DRAG_HISTORY_MS = 90
const DRAG_FLICK = 0.65

const ROW_WIDE = { w: 520, h: 360 }
const ROW_DESK = { w: 460, h: 320 }
const ROW_MID = { w: 400, h: 280 }
const ROW_NARROW = { w: 280, h: 200 }
const DECK_PEEK_X = 26
const DECK_PEEK_Y = -20

// Estimates a comfortable font size from box dimensions and text length in a
// single pass without running a multi-step DOM reflow loop.
function estimateFitFontSize(width, height, text, min, max, ceiling, isBody) {
    const cap = ceiling ? Math.min(max, ceiling) : max
    if (width < 8 || height < 8) {
        return min
    }
    const raw = typeof text === 'string' ? text : ''
    const len = Math.max(1, Array.from(raw).length)
    const lines = Math.max(1, raw.split('\n').length)
    const usableW = Math.max(80, width - 24)
    const usableH = Math.max(60, height - 36)
    const lineHeight = isBody ? 1.6 : 1.18
    const charRatio = isBody ? 0.54 : 0.58
    const areaFactor = Math.sqrt((usableW * usableH) / (len * charRatio * lineHeight * 1.35))
    const lineFactor = usableH / (lines * lineHeight * 1.1)
    const rawSize = Math.floor(Math.min(areaFactor, lineFactor))
    return Math.max(min, Math.min(cap, rawSize))
}

function sizeTier(px) {
    if (px >= 38) return 'lg'
    if (px >= 28) return 'md'
    return 'sm'
}

function FittedCopy({ tag: Tag = 'div', className, min, max, ceiling = null, onFit = null, isBody = false, textValue = '', children }) {
    const boxRef = useRef(null)
    const textRef = useRef(null)
    const [boxSize, setBoxSize] = useState({ w: 0, h: 0 })

    useLayoutEffect(() => {
        const box = boxRef.current
        if (!box) {
            return undefined
        }
        let raf = 0
        const read = () => {
            const w = box.clientWidth
            const h = box.clientHeight
            setBoxSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }))
        }
        read()
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(raf)
            raf = requestAnimationFrame(read)
        })
        observer.observe(box)
        return () => {
            cancelAnimationFrame(raf)
            observer.disconnect()
        }
    }, [])

    const fontSize = useMemo(
        () => estimateFitFontSize(boxSize.w, boxSize.h, textValue, min, max, ceiling, isBody),
        [boxSize.w, boxSize.h, textValue, min, max, ceiling, isBody],
    )

    useLayoutEffect(() => {
        onFit?.(fontSize)
        const box = boxRef.current
        const text = textRef.current
        if (!box || !text || boxSize.h < 8) {
            return
        }
        const overflow = text.scrollHeight > box.clientHeight + 2 || text.scrollWidth > box.clientWidth + 2
        box.classList.toggle('arc-gallery__fit--overflow', overflow)
    }, [fontSize, boxSize.w, boxSize.h, textValue, onFit])

    return (
        <div className="arc-gallery__fit" ref={boxRef}>
            <Tag
                ref={textRef}
                className={className}
                data-size={Tag === 'h2' ? sizeTier(fontSize) : undefined}
                style={{ fontSize: `${fontSize}px` }}
            >
                {children}
            </Tag>
        </div>
    )
}

export function wrapIndex(index, length) {
    if (!length) {
        return 0
    }
    return ((Math.round(index) % length) + length) % length
}

// Pure gesture outcome helper: returns +1 (next), -1 (previous), or 0 (snap back).
// Dragging left or up advances to the next card (+1); right or down goes back (-1).
export function dragStepDirection(dx, dy, vx, vy, threshold = SLOP.fine, commit = DRAG_COMMIT, flick = DRAG_FLICK) {
    const travel = Math.hypot(dx, dy)
    const speed = Math.hypot(vx, vy)
    const committed = travel >= commit || (travel >= threshold && speed >= flick)
    if (!committed) {
        return 0
    }
    const useVelocity = Math.abs(vx) >= flick || Math.abs(vy) >= flick
    const ax = useVelocity ? vx : dx
    const ay = useVelocity ? vy : dy
    if (Math.abs(ax) >= Math.abs(ay)) {
        return ax < 0 ? 1 : -1
    }
    return ay < 0 ? 1 : -1
}

function keepsOwnKeys(target) {
    if (!(target instanceof Element)) {
        return false
    }
    if (target instanceof HTMLElement && target.isContentEditable) {
        return true
    }
    return Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))
}

function recentVelocity(hist, now) {
    if (!hist || hist.length < 2) {
        return { x: 0, y: 0 }
    }
    const last = hist[hist.length - 1]
    const first = hist[0]
    const dt = last.t - first.t
    if (dt <= 0 || now - last.t > DRAG_HISTORY_MS) {
        return { x: 0, y: 0 }
    }
    return {
        x: (last.x - first.x) / dt,
        y: (last.y - first.y) / dt,
    }
}

function deckPlace(index, activeIndex, length) {
    let steps = index - activeIndex
    if (length > 0 && steps < 0) {
        steps += length
    }
    const depth = steps === 0 ? 0 : Math.min(steps, 3)
    return {
        steps,
        x: depth * DECK_PEEK_X,
        y: depth * DECK_PEEK_Y,
        z: -depth * 18,
        rotateY: 0,
        rotateZ: depth * -3.5,
        scale: 1 - depth * 0.04,
        opacity: steps > 3 ? 0 : 1,
        distance: depth,
    }
}

export function rowSizeFor(viewport) {
    if (viewport < 720) {
        return ROW_NARROW
    }
    if (viewport < 1100) {
        return ROW_MID
    }
    if (viewport < 1280) {
        return ROW_DESK
    }
    return ROW_WIDE
}

export default function ArcGallery({
    cards = [],
    activeIndex = 0,
    onActiveIndexChange = null,
    onFlip = null,
    flipRequest = undefined,
    dragEnabled = true,
    keysEnabled = true,
    face,
    onFaceChange = null,
    preview = null,
    large = false,
    narrow = null,
    theme = 'White',
    className = '',
}) {
    const reduce = useReducedMotion()
    const count = cards.length
    const [flippedIds, setFlippedIds] = useState({})
    const [hasFlipped, setHasFlipped] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [viewport, setViewport] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth))

    const dragX = useMotionValue(0)
    const dragY = useMotionValue(0)
    const settleXRef = useRef(null)
    const settleYRef = useRef(null)
    const flingTimerRef = useRef(null)
    const dragRef = useRef(null)
    const flipRequestRef = useRef(flipRequest)
    const flippedRef = useRef({})
    const galleryRef = useRef(null)
    const [fitted, setFitted] = useState(null)
    const [titleSize, setTitleSize] = useState(52)

    const cardSize = large && fitted
        ? fitted
        : (viewport < 720 && narrow ? narrow : rowSizeFor(viewport))

    const stopMotion = useCallback(() => {
        settleXRef.current?.stop()
        settleYRef.current?.stop()
        settleXRef.current = null
        settleYRef.current = null
        if (flingTimerRef.current) {
            window.clearTimeout(flingTimerRef.current)
            flingTimerRef.current = null
        }
    }, [])

    useEffect(() => () => stopMotion(), [stopMotion])

    useLayoutEffect(() => {
        if (!large) {
            setFitted(null)
            return undefined
        }
        const node = galleryRef.current
        if (!node) {
            return undefined
        }
        const measure = () => {
            const rect = node.getBoundingClientRect()
            setFitted({
                w: Math.max(240, Math.round(rect.width - 40)),
                h: Math.max(220, Math.round(rect.height - 24)),
            })
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(node)
        return () => observer.disconnect()
    }, [large])

    useEffect(() => {
        const onResize = () => setViewport(window.innerWidth)
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [])

    useEffect(() => {
        const id = cards[activeIndex]?.id
        if (!id || !flippedRef.current[id]) {
            return
        }
        const next = { ...flippedRef.current }
        delete next[id]
        flippedRef.current = next
        setFlippedIds(next)
    }, [activeIndex, cards])

    const stepCard = useCallback((direction) => {
        if (!count) {
            return
        }
        const next = wrapIndex(activeIndex + direction, count)
        if (typeof onActiveIndexChange === 'function') {
            onActiveIndexChange(next)
        }
    }, [activeIndex, count, onActiveIndexChange])

    const flipCard = useCallback((id) => {
        if (!id) {
            return
        }
        setHasFlipped(true)
        const nextBack = !flippedRef.current[id]
        const next = { ...flippedRef.current, [id]: nextBack }
        flippedRef.current = next
        setFlippedIds(next)
        if (typeof onFlip === 'function') {
            onFlip(id, nextBack)
        }
        if (typeof onFaceChange === 'function') {
            onFaceChange(nextBack ? 'back' : 'front')
        }
    }, [onFlip, onFaceChange])

    useEffect(() => {
        if (face !== 'front' && face !== 'back') {
            return
        }
        const id = cards[activeIndex]?.id
        if (!id) {
            return
        }
        const wantBack = face === 'back'
        if (Boolean(flippedRef.current[id]) === wantBack) {
            return
        }
        const next = { ...flippedRef.current, [id]: wantBack }
        flippedRef.current = next
        setFlippedIds(next)
    }, [face, activeIndex, cards])

    useEffect(() => {
        if (Object.is(flipRequestRef.current, flipRequest)) {
            return
        }
        flipRequestRef.current = flipRequest
        flipCard(cards[activeIndex]?.id)
    }, [flipRequest, flipCard, cards, activeIndex])

    useEffect(() => {
        if (!keysEnabled) {
            return undefined
        }
        const onEnter = (event) => {
            if (event.key !== 'Enter' || event.ctrlKey || event.metaKey || event.altKey) {
                return
            }
            if (keepsOwnKeys(event.target)) {
                return
            }
            if (event.target instanceof Element && event.target.closest('button, a')) {
                return
            }
            event.preventDefault()
            event.stopPropagation()
            if (event.repeat) {
                return
            }
            flipCard(cards[activeIndex]?.id)
        }
        window.addEventListener('keydown', onEnter, true)
        return () => window.removeEventListener('keydown', onEnter, true)
    }, [keysEnabled, flipCard, cards, activeIndex])

    useEffect(() => {
        if (!keysEnabled) {
            return undefined
        }
        const onKeyDown = (event) => {
            if (event.ctrlKey || event.metaKey || event.altKey) {
                return
            }
            if (keepsOwnKeys(event.target) && (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Enter' || event.key === 'Escape')) {
                return
            }
            if (event.key === 'ArrowLeft') {
                event.preventDefault()
                stepCard(-1)
                return
            }
            if (event.key === 'ArrowRight') {
                event.preventDefault()
                stepCard(1)
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [stepCard, keysEnabled])

    const springBack = useCallback((vx = 0, vy = 0) => {
        stopMotion()
        if (reduce) {
            dragX.jump(0)
            dragY.jump(0)
            return
        }
        settleXRef.current = animate(dragX, 0, {
            type: 'spring',
            stiffness: 460,
            damping: 38,
            velocity: vx * 1000,
            restDelta: 0.5,
        })
        settleYRef.current = animate(dragY, 0, {
            type: 'spring',
            stiffness: 460,
            damping: 38,
            velocity: vy * 1000,
            restDelta: 0.5,
        })
    }, [dragX, dragY, reduce, stopMotion])

    const releaseCapture = (pointerId) => {
        const node = galleryRef.current
        if (!node) return
        try {
            if (node.hasPointerCapture?.(pointerId)) {
                node.releasePointerCapture(pointerId)
            }
        } catch {}
    }

    const onPointerDown = useCallback((event) => {
        if (!dragEnabled || event.button !== 0 || dragRef.current) {
            return
        }
        if (event.target instanceof Element && event.target.closest('button, input, textarea, a, [data-no-drag]')) {
            return
        }
        stopMotion()
        const scrollBox = event.target instanceof Element
            ? event.target.closest('.arc-gallery__fit--overflow')
            : null
        const canScrollBack = Boolean(scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 2)
        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            slop: event.pointerType === 'touch' ? SLOP.coarse : SLOP.fine,
            mode: 'pending',
            canScrollBack,
            hist: [],
        }
    }, [dragEnabled, stopMotion])

    const onPointerMove = useCallback((event) => {
        const gesture = dragRef.current
        if (!gesture || gesture.pointerId !== event.pointerId || gesture.mode === 'scroll') {
            return
        }
        const dx = event.clientX - gesture.startX
        const dy = event.clientY - gesture.startY
        if (gesture.mode === 'pending') {
            if (Math.hypot(dx, dy) < gesture.slop) {
                return
            }
            if (gesture.canScrollBack && Math.abs(dy) > Math.abs(dx) * 1.2) {
                gesture.mode = 'scroll'
                return
            }
            gesture.mode = 'drag'
            setIsDragging(true)
            try {
                galleryRef.current?.setPointerCapture?.(event.pointerId)
            } catch {}
        }
        const now = performance.now()
        gesture.hist.push({ t: now, x: event.clientX, y: event.clientY })
        while (gesture.hist.length > 2 && now - gesture.hist[0].t > DRAG_HISTORY_MS) {
            gesture.hist.shift()
        }
        dragX.set(dx)
        dragY.set(dy)
    }, [dragX, dragY])

    const finishPointer = useCallback((event, cancelled) => {
        const gesture = dragRef.current
        if (!gesture || gesture.pointerId !== event.pointerId) {
            return
        }
        dragRef.current = null
        releaseCapture(event.pointerId)
        setIsDragging(false)

        if (gesture.mode === 'scroll') {
            return
        }
        if (cancelled) {
            springBack(0, 0)
            return
        }
        if (gesture.mode === 'pending') {
            dragX.jump(0)
            dragY.jump(0)
            flipCard(cards[activeIndex]?.id)
            return
        }

        const dx = event.clientX - gesture.startX
        const dy = event.clientY - gesture.startY
        const velocity = recentVelocity(gesture.hist, performance.now())
        const step = dragStepDirection(dx, dy, velocity.x, velocity.y, gesture.slop, DRAG_COMMIT, DRAG_FLICK)
        if (step === 0) {
            springBack(velocity.x, velocity.y)
            return
        }

        if (reduce) {
            dragX.jump(0)
            dragY.jump(0)
            stepCard(step)
            return
        }

        stopMotion()
        const flingX = dx + velocity.x * 110 + (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? -90 : 90) : 0)
        const flingY = dy + velocity.y * 110 + (Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? -70 : 70) : 0)
        settleXRef.current = animate(dragX, flingX, { duration: 0.11, ease: [0.2, 0, 0, 1] })
        settleYRef.current = animate(dragY, flingY, { duration: 0.11, ease: [0.2, 0, 0, 1] })
        flingTimerRef.current = window.setTimeout(() => {
            flingTimerRef.current = null
            dragX.jump(0)
            dragY.jump(0)
            stepCard(step)
        }, 100)
    }, [activeIndex, cards, dragX, dragY, flipCard, reduce, springBack, stepCard, stopMotion])

    const visibleCards = useMemo(() => {
        if (!count) {
            return []
        }
        const out = []
        for (let index = 0; index < count; index += 1) {
            const place = deckPlace(index, activeIndex, count)
            if (place.steps <= 3) {
                out.push({ card: cards[index], index, place })
            }
        }
        return out
    }, [cards, activeIndex, count])

    if (!count) {
        return (
            <div className={`arc-gallery arc-gallery--empty ${className}`} data-theme={theme}>
                <EmptyCardMark />
                <p className="arc-gallery__empty">This level has no cards.</p>
            </div>
        )
    }

    return (
        <div
            ref={galleryRef}
            className={`arc-gallery arc-gallery--row ${className}`}
            data-theme={theme}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => finishPointer(event, false)}
            onPointerCancel={(event) => finishPointer(event, true)}
            onLostPointerCapture={(event) => finishPointer(event, true)}
            style={{ '--row-w': `${cardSize.w}px`, '--row-h': `${cardSize.h}px` }}
        >
            <div className="arc-gallery__stage">
                {visibleCards.map(({ card, index, place }) => {
                    const isActive = index === activeIndex
                    const flipped = Boolean(flippedIds[card.id])
                    const style = {
                        transform: `translate3d(${place.x.toFixed(2)}px, ${place.y.toFixed(2)}px, ${place.z.toFixed(2)}px) rotateY(${place.rotateY.toFixed(3)}deg) rotateZ(${(place.rotateZ || 0).toFixed(2)}deg) scale(${place.scale.toFixed(4)})`,
                        opacity: place.opacity.toFixed(3),
                        zIndex: isActive ? 40 : Math.max(1, 40 - Math.abs(place.distance)),
                    }
                    const shown = isActive && preview ? preview : null
                    const shownTitle = shown ? shown.title : card.title
                    const shownBody = shown ? shown.body : card.body
                    const renderedBody = renderCardBody(shownBody)
                    const front = (
                        <div className="arc-gallery__face">
                            <span className="arc-gallery__status" data-mastery={card.mastery} aria-hidden="true">
                                {card.mastery === 'mastered' ? (
                                    <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.5} color="currentColor" />
                                ) : null}
                                {card.mastery === 'unmastered' ? (
                                    <HugeiconsIcon icon={MultiplicationSignIcon} size={12} strokeWidth={2.5} color="currentColor" />
                                ) : null}
                            </span>
                            {card.favorite ? (
                                <HugeiconsIcon className="arc-gallery__star" icon={StarIcon} size={18} fill="currentColor" aria-hidden="true" />
                            ) : null}
                            <FittedCopy
                                tag="h2"
                                className="arc-gallery__title"
                                min={22}
                                max={56}
                                onFit={isActive ? setTitleSize : null}
                                textValue={shownTitle}
                            >
                                {shownTitle}
                            </FittedCopy>
                            {!large && isActive && !hasFlipped ? (
                                <span className="arc-gallery__face-hint" aria-hidden="true">Click or Enter to flip</span>
                            ) : null}
                        </div>
                    )
                    const back = (
                        <div className="arc-gallery__face arc-gallery__face--back">
                            <div className="arc-gallery__back-head" aria-hidden="true">
                                <span className="arc-gallery__back-tag">Answer</span>
                                <span className="arc-gallery__back-question">{shownTitle}</span>
                            </div>
                            <FittedCopy
                                className="arc-gallery__body"
                                min={16}
                                max={32}
                                ceiling={titleSize}
                                isBody
                                textValue={shownBody || 'This card has no content yet.'}
                            >
                                {renderedBody || 'This card has no content yet.'}
                            </FittedCopy>
                        </div>
                    )
                    const faceNode = (
                        <FlipCard
                            front={front}
                            back={back}
                            flipped={flipped}
                            onFlipChange={() => {}}
                            flipOnClick={false}
                            draggable={false}
                            tilt={false}
                            glare={false}
                            stiffness={220}
                            damping={26}
                            width={cardSize.w}
                            height={cardSize.h}
                            radius={24}
                            background="var(--rl-surface)"
                            color="var(--rl-ink)"
                            shadow
                            shadowOpacity={isActive ? 0.28 : 0.12}
                            ariaLabel={card.title}
                            className="arc-gallery__flip"
                        />
                    )
                    return (
                        <div
                            className={`arc-gallery__card${isActive ? '' : ' arc-gallery__card--behind'}${isActive && isDragging ? ' arc-gallery__card--dragging' : ''}`}
                            key={card.id}
                            style={style}
                            aria-hidden={!isActive}
                        >
                            {isActive ? (
                                <motion.div className="arc-gallery__mover" style={{ x: dragX, y: dragY }}>
                                    {faceNode}
                                </motion.div>
                            ) : (
                                <div className="arc-gallery__mover">
                                    {faceNode}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
