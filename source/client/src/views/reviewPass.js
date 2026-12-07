// A review pass: one trip through every card of a level.
//
// A pass is not stored anywhere. It lives in the browser for as long as the
// zen mode is open, and the numbers it shows are counted from the cards as
// they are now, the same way the statistics view counts them. Nothing here
// writes to the database.

import { orderLevel, plural } from './treeHelpers.js'

// Has every card of the level been seen in this pass? A card that left the
// level does not keep the pass open, and a level without cards is never
// closed.
export function passIsClosed(cards, seen) {
    const list = Array.isArray(cards) ? cards : []
    if (!list.length) {
        return false
    }
    const ids = seen instanceof Set ? seen : new Set(seen || [])
    return list.every((card) => card && ids.has(card.id))
}

// The sentence of a closed pass. It states the three numbers of the level as
// they are now: mastered, not mastered and unmarked.
export function passSummaryText(cards) {
    const list = Array.isArray(cards) ? cards : []
    const mastered = list.filter((card) => card?.mastery === 'mastered').length
    const notMastered = list.filter((card) => card?.mastery === 'unmastered').length
    const unmarked = list.length - mastered - notMastered
    return `You have been through ${plural(list.length, 'card')} in this level: ${mastered} mastered, ${notMastered} not mastered, ${unmarked} unmarked.`
}

// The oldest card of the level that carries this mastery state, or null.
export function firstCardWithMastery(cards, state) {
    const list = (Array.isArray(cards) ? cards : []).filter((card) => card?.mastery === state)
    const ordered = orderLevel(list)
    return ordered.length ? ordered[0] : null
}
