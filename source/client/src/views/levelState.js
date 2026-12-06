// Pure helpers for one level: which card comes next, and which local
// marks the server has already confirmed.

// Where to land after the card at `missingId` leaves the level.
// The next card takes its place. When there is no next card, the previous one does.
export function fallbackIndex(nextIds, previousIds, missingId) {
    const next = Array.isArray(nextIds) ? nextIds : []
    const previous = Array.isArray(previousIds) ? previousIds : []
    const position = previous.indexOf(missingId)
    if (position < 0 || next.includes(missingId)) {
        return -1
    }
    const forward = neighbourIndex(next, previous, position, 1)
    if (forward >= 0) {
        return forward
    }
    return neighbourIndex(next, previous, position, -1)
}

export function neighbourIndex(ids, previous, position, step) {
    for (let index = position + step; step > 0 ? index < previous.length : index >= 0; index += step) {
        const found = ids.indexOf(previous[index])
        if (found >= 0) {
            return found
        }
    }
    return -1
}

export function reconcileOverrides(earlier, freshCards) {
    const next = {}
    let dirty = false
    for (const [id, patch] of Object.entries(earlier || {})) {
        const server = (freshCards || []).find((card) => card.id === id)
        if (!server) {
            dirty = true
            continue
        }
        const kept = {}
        for (const [key, value] of Object.entries(patch)) {
            if (server[key] !== value) {
                kept[key] = value
            }
        }
        if (Object.keys(kept).length !== Object.keys(patch).length) {
            dirty = true
        }
        if (Object.keys(kept).length) {
            next[id] = kept
        }
    }
    return dirty ? next : earlier
}

export function applyOverrides(cards, overrides) {
    return (cards || []).map((card) => {
        const patch = overrides[card.id]
        return patch ? { ...card, ...patch } : card
    })
}
