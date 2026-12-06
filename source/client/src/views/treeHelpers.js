// Shared reading of the tree. The three views and the application use these
// functions instead of keeping a copy each.

// The cards of a level with the body of every one of them.
//
// The level read does not carry the body of a card, so the tree read is the
// only source of it. A card that is in the level but not in the tree keeps an
// empty body. The favorite flag comes from the level and is a boolean.
export function mergeBodies(cards, treeCards) {
    const bodies = new Map()
    for (const card of treeCards || []) {
        if (card && card.id) {
            bodies.set(card.id, typeof card.body === 'string' ? card.body : '')
        }
    }
    return (Array.isArray(cards) ? cards : []).map((card) => ({
        ...card,
        body: bodies.has(card.id) ? bodies.get(card.id) : '',
        favorite: Boolean(card.favorite),
    }))
}

// The folder with this id and the folders above it, outermost first.
// A parent that points back into the chain stops the walk.
export function folderChain(folders, folderId) {
    const byId = new Map((folders || []).map((entry) => [entry.id, entry]))
    const chain = []
    const seen = new Set()
    let current = folderId ? byId.get(folderId) : null
    while (current && !seen.has(current.id)) {
        seen.add(current.id)
        chain.unshift(current)
        current = current.parent_id ? byId.get(current.parent_id) : null
    }
    return chain
}

// The folders above a folder, outermost first. The folder itself is left out.
export function ancestorChain(folders, folder) {
    if (!folder || !folder.id) {
        return []
    }
    const chain = folderChain(folders, folder.id)
    if (chain.length && chain[chain.length - 1].id === folder.id) {
        return chain.slice(0, -1)
    }
    return chain
}

// The oldest card first. The same instant keeps the sequence number, and a
// card without a usable time is treated as the earliest and keeps its place.
export function orderLevel(cards) {
    const list = Array.isArray(cards) ? cards : []
    return list
        .map((card, index) => ({ card, index }))
        .sort((left, right) => {
            const byTime = timeOf(left.card) - timeOf(right.card)
            if (byTime !== 0) {
                return byTime
            }
            return sequenceOf(left) - sequenceOf(right)
        })
        .map((entry) => entry.card)
}

// "1 card", "3 cards".
export function plural(count, noun) {
    return `${count} ${noun}${count === 1 ? '' : 's'}`
}

export { errorText } from '../api.js'

function timeOf(card) {
    const time = new Date(card?.created_at).getTime()
    return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY
}

function sequenceOf(entry) {
    const ord = Number(entry.card?.ord)
    return Number.isFinite(ord) ? ord : entry.index
}
