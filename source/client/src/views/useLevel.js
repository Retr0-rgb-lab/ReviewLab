// One level: the read, the local marks, and which card the address points at.

import { useCallback, useEffect, useRef, useState } from 'react'
import { loadLevel, useLevel as useStoredLevel } from '../dataStore.js'
import { neighbourIndex } from './levelState.js'
import { folderPath } from './routes.js'
import { errorText } from './treeHelpers.js'

export function useLevel({
    folderId,
    itemId,
    navigate,
    pendingEditId,
    onOpenCreated,
    suppressEmptyItem = null,
}) {
    const stored = useStoredLevel(folderId)
    const [activeIndex, setActiveIndex] = useState(0)

    const lastIds = useRef([])
    const fallbackRef = useRef(null)
    const itemIdRef = useRef(itemId)
    const onOpenCreatedRef = useRef(onOpenCreated)
    itemIdRef.current = itemId
    onOpenCreatedRef.current = onOpenCreated

    const reload = useCallback(() => {
        if (folderId) {
            loadLevel(folderId, { force: true })
        }
    }, [folderId])

    const status = !folderId ? 'empty' : (stored.stale ? 'ready' : stored.status)
    const loadError = errorText(stored.error, '')
    const level = stored.folder ? { folder: stored.folder, folders: stored.folders, cards: stored.cards } : null
    const cards = stored.cards
    const cardsWithBody = stored.cards

    useEffect(() => {
        const ids = cardsWithBody.map((card) => card.id)
        const missing = itemIdRef.current
        const previous = lastIds.current
        if (missing && previous.includes(missing) && !ids.includes(missing) && ids.length) {
            const position = previous.indexOf(missing)
            let fallback = neighbourIndex(ids, previous, position, 1)
            if (fallback < 0) {
                fallback = neighbourIndex(ids, previous, position, -1)
            }
            fallbackRef.current = fallback >= 0 ? { index: fallback } : null
        }
        if (status === 'ready') {
            lastIds.current = ids
        }
    }, [cardsWithBody, status])

    useEffect(() => {
        if (status !== 'ready' || !folderId) {
            return
        }
        if (!level || !level.folder || level.folder.id !== folderId) {
            return
        }
        const ids = cardsWithBody.map((card) => card.id)
        const createdId = pendingEditId && pendingEditId.current
        if (createdId && ids.includes(createdId)) {
            const index = ids.indexOf(createdId)
            setActiveIndex(index)
            fallbackRef.current = null
            onOpenCreatedRef.current?.(createdId)
            if (itemId === createdId) {
                pendingEditId.current = null
            } else {
                navigate(folderPath(folderId, createdId))
            }
            return
        }
        if (!ids.length) {
            setActiveIndex(0)
            fallbackRef.current = null
            if (itemId) {
                navigate(folderPath(folderId), { replace: true })
            }
            return
        }
        if (!itemId && suppressEmptyItem && suppressEmptyItem.current) {
            setActiveIndex(0)
            fallbackRef.current = null
            return
        }
        const fromRoute = itemId ? ids.indexOf(itemId) : -1
        if (fromRoute >= 0) {
            setActiveIndex(fromRoute)
            fallbackRef.current = null
            return
        }
        const fallback = fallbackRef.current
        const index = fallback && fallback.index >= 0 && fallback.index < ids.length ? fallback.index : 0
        setActiveIndex(index)
        navigate(folderPath(folderId, ids[index]), { replace: true })
    }, [status, cardsWithBody, itemId, folderId, navigate, level, pendingEditId])

    useEffect(() => () => {
        if (pendingEditId) {
            pendingEditId.current = null
        }
    }, [folderId, pendingEditId])

    const active = cardsWithBody[activeIndex] || null

    return {
        level,
        status,
        loadError,
        cards,
        cardsWithBody,
        active,
        activeIndex,
        setActiveIndex,
        reload,
    }
}
