// The checks of the pure functions of the application.
//
// Every check states what the product specification asks for, so the file can
// also be used as the test table of the report. The runner is
// source/tests/run.mjs, which bundles this file and runs it.

import assert from 'node:assert/strict'

import {
    bodySnippet,
    dayGroup,
    flattenSearchGroups,
    groupSearchResults,
    highlightParts,
    isSearchShortcut,
    matchesQuery,
    moveSelection,
    normalizeQuery,
    openSearchResult,
    pathLabel,
    searchRows,
} from '../client/src/views/searchActions.js'
import { visibleTreeRows } from '../client/src/components/FileTree.jsx'
import { isOverlayOpen, pushOverlay, topOverlayId, viewOwnsKey } from '../client/src/overlayStack.js'

import {
    clearLevelMarks,
    clearMarksText,
    createCard,
    createFolder,
    deleteCard,
    deleteFolder,
    removalConfirmText,
    renameCard,
    renameFolder,
    setMastery,
    updateCardBody,
} from '../client/src/views/fileActions.js'

import { readApiError } from '../client/src/api.js'
import { newZenCard, resolveInitialIndex, rowKind } from '../client/src/views/ZenView.jsx'
import { renderCardBody } from '../client/src/views/cardBody.jsx'
import {
    clearFormatting,
    detectActiveMarks,
    toggleBulletList,
    toggleNumberedList,
    toggleWrap,
} from '../client/src/views/editFormatting.js'
import { completionRate, markedCount, rateSummary, unmarkedCount, unmasteredCards } from '../client/src/views/StatsView.jsx'
import { firstCardWithMastery, passIsClosed, passSummaryText } from '../client/src/views/reviewPass.js'
import { rowName, rowPath } from '../client/src/components/SearchPalette.jsx'
import { masteryShare } from '../client/src/components/MasteryDial.jsx'
import { dragStepDirection, rowSizeFor, wrapIndex } from '../client/src/components/ArcGallery.jsx'
import { NAME_LIMIT, TITLE_LIMIT, BODY_LIMIT, codePoints, draftProblem, validateBody, validateName, validateTitle } from '../client/src/views/validation.js'
import { ancestorChain, errorText, folderChain, mergeBodies, orderLevel, plural } from '../client/src/views/treeHelpers.js'
import { applyOverrides, fallbackIndex, reconcileOverrides } from '../client/src/views/levelState.js'
import { folderPath, parseFolderId, statsPath, zenPath } from '../client/src/views/routes.js'
import { fetchDeleteImpact } from '../client/src/views/levelActions.js'
import { calls, resetCalls } from './stubs/supabase.js'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const checks = []

// Every check is collected first and run one after the other by the runner,
// because some of them share the recorded calls of the API stub.
export function check(id, what, fn) {
    checks.push({ id, what, fn })
}

const NOW = new Date('2026-11-20T12:00:00')
const day = (offset, hour = 12) => {
    const date = new Date(NOW)
    date.setDate(date.getDate() + offset)
    date.setHours(hour, 0, 0, 0)
    return date.toISOString()
}

// ---------------------------------------------------------------- search

check('S.1', 'Ctrl+K and Cmd+K open the search, other keys do not', () => {
    assert.equal(isSearchShortcut({ key: 'k', ctrlKey: true }), true)
    assert.equal(isSearchShortcut({ key: 'k', metaKey: true }), true)
    assert.equal(isSearchShortcut({ key: 'K', ctrlKey: true }), true)
    assert.equal(isSearchShortcut({ key: 'k' }), false)
    assert.equal(isSearchShortcut({ key: 'j', ctrlKey: true }), false)
})

check('S.2', 'the search shortcut does nothing while a delete confirmation is open', () => {
    assert.equal(isSearchShortcut({ key: 'k', ctrlKey: true }, { confirmOpen: true }), false)
})

check('S.3', 'the query is trimmed', () => {
    assert.equal(normalizeQuery('  requirement  '), 'requirement')
    assert.equal(normalizeQuery(''), '')
    assert.equal(normalizeQuery(null), '')
})

check('S.4', 'an empty query matches every item, the root folder included', () => {
    assert.equal(matchesQuery({ kind: 'folder', name: 'Anything' }, ''), true)
    assert.equal(matchesQuery({ kind: 'folder', name: 'Anything' }, '   '), true)
})

check('S.5', 'a query matches a folder by its name and a card by its title or its body', () => {
    assert.equal(matchesQuery({ kind: 'folder', name: 'Integration' }, 'integr'), true)
    assert.equal(matchesQuery({ kind: 'folder', name: 'Integration' }, 'INTEG'), true)
    assert.equal(matchesQuery({ kind: 'card', title: 'What is a requirement?' }, 'require'), true)
    assert.equal(matchesQuery({ kind: 'card', title: 'A', body: 'Assembling components' }, 'assembling'), true)
    assert.equal(matchesQuery({ kind: 'card', title: 'A', body: 'B' }, 'zzz'), false)
})

check('S.6', 'the groups are Today, Yesterday and Earlier', () => {
    assert.equal(dayGroup(day(0, 9), NOW), 'Today')
    assert.equal(dayGroup(day(-1, 9), NOW), 'Yesterday')
    assert.equal(dayGroup(day(-3, 9), NOW), 'Earlier')
    assert.equal(dayGroup(day(-40, 9), NOW), 'Earlier')
})

check('S.7', 'the results come back in the order Today, Yesterday, Earlier, and an empty group is left out', () => {
    const items = [
        { id: 'a', kind: 'card', title: 'A', updated_at: day(-5), created_at: day(-5) },
        { id: 'b', kind: 'card', title: 'B', updated_at: day(0), created_at: day(0) },
        { id: 'c', kind: 'card', title: 'C', updated_at: day(-1), created_at: day(-1) },
    ]
    const groups = groupSearchResults(items, '', NOW)
    assert.deepEqual(groups.map((group) => group.label), ['Today', 'Yesterday', 'Earlier'])
})

check('S.8', 'inside a group the newest change comes first, and the same time keeps the order of creation', () => {
    const items = [
        { id: 'old', kind: 'card', title: 'old', updated_at: day(0, 8), created_at: day(-9) },
        { id: 'new', kind: 'card', title: 'new', updated_at: day(0, 10), created_at: day(-2) },
    ]
    const groups = groupSearchResults(items, '', NOW)
    assert.deepEqual(groups[0].items.map((item) => item.id), ['new', 'old'])
})

check('S.9', 'the path of a result runs from the outermost folder to its parent', () => {
    const root = { id: 'r', name: 'Software Engineering' }
    const middle = { id: 'm', name: 'Integration' }
    assert.equal(pathLabel({ id: 'r', parent_id: null }, []), '')
    assert.equal(pathLabel({ id: 'm', parent_id: 'r' }, [root]), 'Software Engineering')
    assert.equal(pathLabel({ id: 'c', parent_id: 'm' }, [root, middle]), 'Software Engineering / Integration')
})

check('S.10', 'the selection stops at the ends of the list and does not wrap around', () => {
    assert.equal(moveSelection(0, -1, 5), 0)
    assert.equal(moveSelection(4, 1, 5), 4)
    assert.equal(moveSelection(1, 1, 5), 2)
    assert.equal(moveSelection(3, -1, 5), 2)
    assert.equal(moveSelection(0, 1, 0), 0)
})

check('S.11', 'opening a result of the search says what to open', () => {
    assert.deepEqual(openSearchResult({ kind: 'folder', id: 'f1' }), { target: 'folder', folderId: 'f1' })
    assert.deepEqual(openSearchResult({ kind: 'card', id: 'c1', folder_id: 'f1' }),
        { target: 'card', cardId: 'c1', folderId: 'f1' })
})

check('S.13', 'the groups flatten in order and leave an empty group out', () => {
    const flat = flattenSearchGroups([
        { label: 'Today', items: [{ id: 'a' }, { id: 'b' }] },
        { label: 'Yesterday', items: [] },
        { label: 'Earlier', items: [{ id: 'c' }] },
    ])
    assert.deepEqual(flat.map((item) => item.id), ['a', 'b', 'c'])
    assert.equal(flat.length, 3)
    assert.deepEqual(flattenSearchGroups([]), [])
})

check('S.14', 'the root folder has no path and a card two levels down has both folders', () => {
    const tree = {
        folders: [
            { id: 'root', name: 'Root', parent_id: null },
            { id: 'middle', name: 'Middle', parent_id: 'root' },
        ],
        cards: [{ id: 'c1', title: 'A card', folder_id: 'middle' }],
    }
    const rows = searchRows(tree)
    const root = rows.find((row) => row.id === 'root')
    const card = rows.find((row) => row.id === 'c1')
    assert.equal(pathLabel(root, root.ancestors), '')
    assert.equal(pathLabel(card, card.ancestors), 'Root / Middle')
})

check('S.15', 'the rows of the tree include the root folder', () => {
    const tree = {
        folders: [{ id: 'root', name: 'Root', parent_id: null }],
        cards: [],
    }
    const rows = searchRows(tree)
    assert.equal(rows.length, 1)
    assert.equal(rows[0].kind, 'folder')
    assert.equal(rows[0].name, 'Root')
})

check('S.16', 'the day across a daylight saving change is still yesterday', () => {
    const now = new Date(2026, 2, 30, 12, 0, 0)
    const before = new Date(2026, 2, 29, 12, 0, 0)
    const twoDays = new Date(2026, 2, 28, 12, 0, 0)
    assert.equal(dayGroup(before.toISOString(), now), 'Yesterday')
    assert.equal(dayGroup(twoDays.toISOString(), now), 'Earlier')
})

check('O.1', 'an overlay stack is last in first out and reports when it is empty', () => {
    const release = pushOverlay('search')
    assert.equal(isOverlayOpen(), true)
    assert.equal(topOverlayId(), 'search')
    const releaseSecond = pushOverlay('delete')
    assert.equal(topOverlayId(), 'delete')
    releaseSecond()
    assert.equal(topOverlayId(), 'search')
    assert.equal(isOverlayOpen(), true)
    release()
    assert.equal(isOverlayOpen(), false)
    assert.equal(topOverlayId(), null)
})

check('O.2', 'a key press that an overlay took never belongs to the view, even after the overlay closed', () => {
    assert.equal(viewOwnsKey({ defaultPrevented: false }), true)
    assert.equal(viewOwnsKey({}), true)
    const release = pushOverlay('pass-summary')
    assert.equal(viewOwnsKey({ defaultPrevented: false }), false)
    // The overlay closed on this press, so the stack is empty again, but the
    // press was already taken: the view must not act on it.
    release()
    assert.equal(viewOwnsKey({ defaultPrevented: true }), false)
    assert.equal(viewOwnsKey({ defaultPrevented: false }), true)
})

check('S.12', 'a row of the palette shows the name of the item and the path above it', () => {
    assert.equal(rowName({ kind: 'folder', name: 'A folder' }), 'A folder')
    assert.equal(rowName({ kind: 'card', title: 'A card' }), 'A card')
    assert.equal(rowPath({ kind: 'card', id: 'c', title: 't', ancestors: [{ name: 'Root' }] }), 'Root')
    assert.equal(rowPath({ kind: 'folder', id: 'r', parent_id: null, ancestors: [] }), '')
})

check('S.17', 'highlightParts splits case-insensitive matches and bodySnippet extracts matching excerpts', () => {
    assert.deepEqual(highlightParts('ReviewLab Card', 'lab'), [
        { text: 'Review', match: false },
        { text: 'Lab', match: true },
        { text: ' Card', match: false },
    ])
    assert.deepEqual(highlightParts('ReviewLab', ''), [{ text: 'ReviewLab', match: false }])
    assert.equal(bodySnippet('First sentence. Matching keyword sits here.', 'keyword'), 'First sentence. Matching keyword sits here.')
    assert.equal(bodySnippet('No match here', 'zzz'), '')
})

check('U.11', 'visibleTreeRows hides children of collapsed folders while keeping expanded folders visible', () => {
    const folders = [
        { id: 'r', name: 'Root', parent_id: null },
        { id: 'c', name: 'Child', parent_id: 'r' },
    ]
    const cards = [
        { id: 'k1', title: 'Root card', folder_id: 'r' },
        { id: 'k2', title: 'Child card', folder_id: 'c' },
    ]
    const expanded = visibleTreeRows(folders, cards, new Set())
    assert.equal(expanded.length, 4)
    const collapsed = visibleTreeRows(folders, cards, new Set(['r']))
    assert.equal(collapsed.length, 1)
    assert.equal(collapsed[0].folder.id, 'r')
    assert.equal(collapsed[0].collapsed, true)
})

// ------------------------------------------------------------ validation

check('V.1', 'a name is trimmed, cannot be empty and is at most 120 characters', () => {
    assert.equal(validateName('  ').ok, false)
    assert.equal(validateName('').ok, false)
    assert.equal(validateName('  a  ').name, 'a')
    assert.equal(validateName('x'.repeat(120)).ok, true)
    assert.equal(validateName('x'.repeat(121)).ok, false)
})

check('V.2', 'the length of a name counts code points, not units of UTF-16', () => {
    assert.equal(validateName('😀'.repeat(120)).ok, true)
    assert.equal(validateName('😀'.repeat(121)).ok, false)
})

check('V.3', 'a title of the zen mode is trimmed, cannot be empty and is at most 120 characters', () => {
    assert.equal(validateTitle('   ').ok, false)
    assert.equal(validateTitle('  a  ').value, 'a')
    assert.equal(validateTitle('x'.repeat(120)).ok, true)
    assert.equal(validateTitle('x'.repeat(121)).ok, false)
    // The reason has to say whether the title is empty or too long.
    assert.match(validateTitle('').error, /required|empty/i)
    assert.match(validateTitle('x'.repeat(121)).error, /120/)
})

check('V.4', 'a body of the zen mode may be empty and is at most 4000 characters', () => {
    assert.equal(validateBody('').ok, true)
    assert.equal(validateBody('   ').value, '')
    assert.equal(validateBody('y'.repeat(4000)).ok, true)
    assert.equal(validateBody('y'.repeat(4001)).ok, false)
    assert.equal(validateBody('😀'.repeat(4000)).ok, true)
})

check('V.5', 'a card has exactly the three states the API accepts', async () => {
    resetCalls()
    for (const state of ['unmarked', 'mastered', 'unmastered']) {
        const result = await setMastery('c1', state)
        assert.equal(result.error, undefined)
    }
    assert.deepEqual(calls.map((call) => call.params.p_mastery), ['unmarked', 'mastered', 'unmastered'])
    resetCalls()
})

// --------------------------------------------------------- the API calls

check('A.1', 'creating a folder calls the API with the parent and the name', async () => {
    resetCalls()
    await createFolder('parent-1', '  Notes  ')
    assert.equal(calls.length, 1)
    assert.equal(calls[0].name, 'api_create_folder')
    assert.deepEqual(calls[0].params, { p_parent: 'parent-1', p_name: 'Notes' })
})

check('A.2', 'a name that is not valid never reaches the database', async () => {
    resetCalls()
    const result = await createFolder('parent-1', '   ')
    assert.ok(result.error)
    assert.equal(calls.length, 0)
})

check('A.3', 'renaming a folder and a card calls the API with the right arguments', async () => {
    resetCalls()
    await renameFolder('f1', 'New name')
    await renameCard('c1', 'New title')
    assert.deepEqual(calls.map((call) => call.name), ['api_rename_folder', 'api_rename_card'])
    assert.deepEqual(calls[0].params, { p_id: 'f1', p_name: 'New name' })
    assert.deepEqual(calls[1].params, { p_id: 'c1', p_title: 'New title' })
})

check('A.4', 'creating a card calls the API without a title, because the title is fixed', async () => {
    resetCalls()
    await createCard('f1')
    assert.equal(calls[0].name, 'api_create_card')
    assert.deepEqual(calls[0].params, { p_folder: 'f1' })
})

check('A.5', 'the body is trimmed before it is sent and an empty body is sent as an empty string', async () => {
    resetCalls()
    await updateCardBody('c1', '  the body  ')
    await updateCardBody('c1', '   ')
    assert.deepEqual(calls[0].params, { p_id: 'c1', p_body: 'the body' })
    assert.deepEqual(calls[1].params, { p_id: 'c1', p_body: '' })
})

check('A.6', 'a body that is too long never reaches the database', async () => {
    resetCalls()
    const result = await updateCardBody('c1', 'y'.repeat(4001))
    assert.ok(result.error)
    assert.equal(calls.length, 0)
})

check('A.7', 'the mastery is sent as one of the three states and nothing else is accepted', async () => {
    resetCalls()
    await setMastery('c1', 'mastered')
    assert.deepEqual(calls[0].params, { p_id: 'c1', p_mastery: 'mastered' })
    resetCalls()
    const result = await setMastery('c1', 'unknown')
    assert.ok(result.error)
    assert.equal(calls.length, 0)
})

check('A.8', 'the root folder is never sent to the database for a delete', async () => {
    resetCalls()
    const result = await deleteFolder('root-1', true)
    assert.ok(result.error)
    assert.equal(calls.length, 0)
})

check('A.9', 'deleting a card calls the API', async () => {
    resetCalls()
    await deleteCard('c1')
    assert.equal(calls[0].name, 'api_delete_card')
    assert.deepEqual(calls[0].params, { p_id: 'c1' })
})

check('A.10', 'the error of the API keeps the status and the code', () => {
    const error = readApiError({ message: 'NAME_TOO_LONG: Name must be at most 120 characters.', code: 'PT400' })
    assert.equal(error.status, 400)
    assert.equal(error.code, 'NAME_TOO_LONG')
    assert.equal(error.message, 'Name must be at most 120 characters.')
    const missing = readApiError({ message: 'NOT_FOUND: That card does not exist.', code: 'PT404' })
    assert.equal(missing.status, 404)
    assert.equal(missing.code, 'NOT_FOUND')
})

// --------------------------------------------------------------- the UI

check('U.1', 'the sentence of the delete confirmation states both numbers', () => {
    const text = removalConfirmText(3, 7, 'folder')
    assert.match(text, /3/)
    assert.match(text, /7/)
    assert.match(text, /folder/i)
    assert.match(text, /card/i)
})

check('U.2', 'the confirmation of a card states zero folders and one card', () => {
    const text = removalConfirmText(0, 1, 'card')
    assert.match(text, /0 folders/)
    assert.match(text, /1 card/)
    assert.match(text, /folder/i)
    assert.doesNotMatch(text, /Delete this card/i)
})

check('U.4', 'the completion rate counts the marked cards over the cards of the level', () => {
    const cards = [
        { mastery: 'mastered' },
        { mastery: 'unmastered' },
        { mastery: 'unmarked' },
    ]
    assert.equal(markedCount(cards), 2)
    assert.equal(completionRate(cards), 67)
    assert.match(rateSummary(cards), /2 of 3/)
})

check('U.5', 'a level without cards has no rate and no division by zero', () => {
    assert.equal(completionRate([]), null)
    assert.equal(markedCount([]), 0)
    assert.equal(rateSummary([]), '')
})

check('U.6', 'the list of the cards that are not mastered leaves the unmarked cards out', () => {
    const cards = [
        { id: 'a', mastery: 'mastered', created_at: '2026-11-01T00:00:00Z' },
        { id: 'b', mastery: 'unmastered', created_at: '2026-11-03T00:00:00Z' },
        { id: 'c', mastery: 'unmastered', created_at: '2026-11-02T00:00:00Z' },
        { id: 'd', mastery: 'unmarked', created_at: '2026-11-04T00:00:00Z' },
    ]
    assert.deepEqual(unmasteredCards(cards).map((card) => card.id), ['c', 'b'])
})

check('U.7', 'a new card starts with the title New page, an empty body and no mark', () => {
    const card = newZenCard({ id: 'c1' })
    assert.equal(card.title, 'New page')
    assert.equal(card.body, '')
    assert.equal(card.mastery, 'unmarked')
})

check('U.8', 'a row of a level is either a folder or a card', () => {
    assert.equal(rowKind({ kind: 'folder' }), 'folder')
    assert.equal(rowKind({ kind: 'card' }), 'card')
    assert.equal(rowKind({ title: 'A card' }), 'card')
    assert.equal(rowKind({ name: 'A folder' }), 'folder')
})

// ------------------------------------------------------------- the dial

check('D.1', 'a level without a marked card has an empty dial and no share', () => {
    assert.deepEqual(masteryShare(0, 0), { p: 0, value: 0, empty: true })
})

check('D.2', 'a level where every card is mastered fills the ring', () => {
    const share = masteryShare(1, 0)
    assert.equal(share.value, 100)
    assert.equal(share.empty, false)
    assert.equal(share.p, 1)
})

check('D.3', 'a level where no card is mastered is not an empty dial', () => {
    const share = masteryShare(0, 2)
    assert.equal(share.value, 0)
    assert.equal(share.empty, false)
    assert.equal(share.p, 0)
})

check('D.4', 'half of the cards mastered gives half of the ring', () => {
    const share = masteryShare(1, 1)
    assert.equal(share.value, 50)
    assert.equal(share.p, 0.5)
})

check('D.5', 'the share counts the marked cards only, and it is rounded', () => {
    const share = masteryShare(3, 1)
    assert.equal(share.value, 75)
    assert.equal(share.p, 0.75)
    assert.equal(masteryShare(1, 2).value, 33)
})

// ----------------------------------------------------------- the gallery

check('G.1', 'the index of a card is wrapped in both directions', () => {
    assert.equal(wrapIndex(-1, 3), 2)
    assert.equal(wrapIndex(3, 3), 0)
    assert.equal(wrapIndex(4, 3), 1)
    assert.equal(wrapIndex(-4, 3), 2)
    assert.equal(wrapIndex(0, 0), 0)
})

check('G.2', 'dragStepDirection follows natural drag direction and velocity flicks', () => {
    assert.equal(dragStepDirection(-70, 0, 0, 0, 5, 56, 0.65), 1)
    assert.equal(dragStepDirection(70, 0, 0, 0, 5, 56, 0.65), -1)
    assert.equal(dragStepDirection(0, -70, 0, 0, 5, 56, 0.65), 1)
    assert.equal(dragStepDirection(0, 70, 0, 0, 5, 56, 0.65), -1)
    assert.equal(dragStepDirection(20, 10, 0.1, 0, 5, 56, 0.65), 0)
    assert.equal(dragStepDirection(-20, 0, -0.8, 0, 5, 56, 0.65), 1)
    assert.equal(dragStepDirection(20, 0, 0.8, 0, 5, 56, 0.65), -1)
})

// ------------------------------------------------------------- the card body

check('E.1', 'the card body shows bold, italic and a bullet, and a stray star stays text', () => {
    const textOf = (node) => {
        if (node == null || typeof node === 'boolean') return ''
        if (typeof node === 'string' || typeof node === 'number') return String(node)
        if (Array.isArray(node)) return node.map(textOf).join('')
        return textOf(node.props?.children)
    }
    const find = (node, type, found = []) => {
        if (node == null || typeof node === 'boolean') return found
        if (typeof node === 'string' || typeof node === 'number') return found
        if (Array.isArray(node)) {
            for (const child of node) find(child, type, found)
            return found
        }
        if (node.type === type) found.push(node)
        find(node.props?.children, type, found)
        return found
    }

    assert.equal(renderCardBody(''), null)

    const nodes = renderCardBody('**a** and *b*\n- c')
    assert.equal(textOf(find(nodes, 'strong')[0]), 'a')
    assert.equal(textOf(find(nodes, 'em')[0]), 'b')
    assert.equal(textOf(find(nodes, 'li')[0]), 'c')
    assert.equal(find(nodes, 'ul').length, 1)
    assert.equal(textOf(nodes).includes('*'), false)

    const stray = renderCardBody('a * star')
    assert.equal(find(stray, 'em').length, 0)
    assert.equal(find(stray, 'strong').length, 0)
    assert.equal(textOf(stray), 'a * star')
})

check('E.2', 'the card body renders underline, strikethrough, and numbered lists while keeping single underscores text', () => {
    const textOf = (node) => {
        if (node == null || typeof node === 'boolean') return ''
        if (typeof node === 'string' || typeof node === 'number') return String(node)
        if (Array.isArray(node)) return node.map(textOf).join('')
        return textOf(node.props?.children)
    }
    const find = (node, type, found = []) => {
        if (node == null || typeof node === 'boolean') return found
        if (typeof node === 'string' || typeof node === 'number') return found
        if (Array.isArray(node)) {
            for (const child of node) find(child, type, found)
            return found
        }
        if (node.type === type) found.push(node)
        find(node.props?.children, type, found)
        return found
    }

    const nodes = renderCardBody('__under__ and ~~old~~\n1. first\n2. second')
    assert.equal(textOf(find(nodes, 'u')[0]), 'under')
    assert.equal(textOf(find(nodes, 's')[0]), 'old')
    assert.equal(find(nodes, 'ol').length, 1)
    assert.deepEqual(find(nodes, 'li').map(textOf), ['first', 'second'])

    const snake = renderCardBody('snake_case __unclosed ~~tilde')
    assert.equal(find(snake, 'u').length, 0)
    assert.equal(find(snake, 's').length, 0)
    assert.equal(textOf(snake), 'snake_case __unclosed ~~tilde')
})

check('E.3', 'editFormatting toggles inline marks, bullet/numbered lists, clearFormatting, and active detection', () => {
    const wrapped = toggleWrap('hello', 0, 5, '__', '__')
    assert.deepEqual(wrapped, { value: '__hello__', start: 2, end: 7 })
    const unwrapped = toggleWrap(wrapped.value, wrapped.start, wrapped.end, '__', '__')
    assert.deepEqual(unwrapped, { value: 'hello', start: 0, end: 5 })

    const bullet = toggleBulletList('alpha\nbeta', 0, 10)
    assert.equal(bullet.value, '- alpha\n- beta')
    const numbered = toggleNumberedList(bullet.value, 0, bullet.value.length)
    assert.equal(numbered.value, '1. alpha\n2. beta')
    const unnumbered = toggleNumberedList(numbered.value, 0, numbered.value.length)
    assert.equal(unnumbered.value, 'alpha\nbeta')

    const active = detectActiveMarks('__hi__', 4, 4)
    assert.equal(active.underline, true)
    assert.equal(active.bold, false)

    const cleared = clearFormatting('- **bold** __under__', 0, 20)
    assert.equal(cleared.value, 'bold under')
})

// ---------------------------------------------------- the level and the tree

check('T.1', 'a level is ordered by creation time, and the same time keeps the sequence number', () => {
    const ordered = orderLevel([
        { id: 'late', created_at: '2020-01-03T00:00:00Z', ord: 1 },
        { id: 'second', created_at: '2020-01-01T00:00:00Z', ord: 2 },
        { id: 'first', created_at: '2020-01-01T00:00:00Z', ord: 1 },
    ])
    assert.deepEqual(ordered.map((card) => card.id), ['first', 'second', 'late'])
})

check('T.2', 'a card with no usable time stays in the order and is not placed at NaN', () => {
    const ordered = orderLevel([
        { id: 'dated', created_at: '2020-01-02T00:00:00Z' },
        { id: 'blank', created_at: 'not-a-date' },
    ])
    assert.deepEqual(ordered.map((card) => card.id), ['blank', 'dated'])
    assert.equal(ordered.some((card) => Number.isNaN(card)), false)
})

check('T.3', 'after a card leaves, the next card takes its place, or the previous one', () => {
    assert.equal(fallbackIndex(['a', 'c'], ['a', 'b', 'c'], 'b'), 1)
    assert.equal(fallbackIndex(['a', 'b'], ['a', 'b', 'c'], 'c'), 1)
    assert.equal(fallbackIndex(['a', 'b', 'c'], ['a', 'b', 'c'], 'b'), -1)
})

check('T.4', 'a mark the server has confirmed is dropped, and one it has not is kept', () => {
    const fresh = [{ id: 'c1', mastery: 'mastered', favorite: false }]
    const confirmed = reconcileOverrides({ c1: { mastery: 'mastered' } }, fresh)
    assert.deepEqual(confirmed, {})
    const pending = reconcileOverrides({ c1: { mastery: 'unmastered' } }, fresh)
    assert.deepEqual(pending, { c1: { mastery: 'unmastered' } })
})

check('T.5', 'a local mark covers the card the server returned', () => {
    const cards = applyOverrides(
        [{ id: 'c1', mastery: 'unmarked', favorite: false }],
        { c1: { mastery: 'mastered' } },
    )
    assert.equal(cards[0].mastery, 'mastered')
    assert.equal(cards[0].favorite, false)
})

check('T.6', 'the body from the tree covers the body from the level', () => {
    const merged = mergeBodies(
        [{ id: 'c1', body: 'from the level', favorite: true }],
        [{ id: 'c1', body: 'from the tree' }],
    )
    assert.equal(merged[0].body, 'from the tree')
})

check('T.7', 'a card the tree does not hold has an empty body, and favorite is a boolean', () => {
    const merged = mergeBodies([{ id: 'c1', favorite: 1 }], [])
    assert.equal(merged[0].body, '')
    assert.equal(merged[0].favorite, true)
    const empty = mergeBodies([{ id: 'c2' }], [])
    assert.equal(empty[0].favorite, false)
})

check('T.8', 'a cycle in parent_id stops the chain', () => {
    const folders = [
        { id: 'a', parent_id: 'b', name: 'A' },
        { id: 'b', parent_id: 'a', name: 'B' },
    ]
    const chain = folderChain(folders, 'a')
    assert.deepEqual(chain.map((folder) => folder.id).sort(), ['a', 'b'])
    const above = ancestorChain(folders, { id: 'a', parent_id: 'b' })
    assert.equal(above.some((folder) => folder.id === 'a'), false)
    assert.ok(above.length < 5)
})

check('T.9', 'one card stays singular and three cards take the plural', () => {
    assert.equal(plural(1, 'card'), '1 card')
    assert.equal(plural(3, 'card'), '3 cards')
})

check('U.3', 'the delete sentence is built from the counts the impact call returns', async () => {
    resetCalls()
    const impact = await fetchDeleteImpact('folder-1')
    assert.equal(calls[0].name, 'api_delete_impact')
    assert.deepEqual(calls[0].params, { p_folder: 'folder-1' })
    assert.equal(
        removalConfirmText(impact.folderCount, impact.cardCount),
        'This removes 0 folders and 0 cards.',
    )
    assert.equal(removalConfirmText(2, 3), 'This removes 2 folders and 3 cards.')
})

check('U.10', 'an error object, an error string and an empty value each give one sentence', () => {
    assert.equal(errorText({ message: 'The folder is gone.' }), 'The folder is gone.')
    assert.equal(errorText('Name is required'), 'Name is required')
    assert.equal(errorText(null, 'Something went wrong.'), 'Something went wrong.')
})

check('V.6', 'the client limits and the CHECK constraints name the same numbers', () => {
    const schema = readFileSync(resolve(__SOURCE_DIR__, 'database', 'schema.sql'), 'utf8')
    const numberIn = (name) => {
        const start = schema.indexOf(`constraint ${name}`)
        assert.ok(start >= 0, name)
        const slice = schema.slice(start, schema.indexOf('),', start))
        return Math.max(...slice.match(/\d+/g).map(Number))
    }
    assert.equal(numberIn('folders_name_length'), NAME_LIMIT)
    assert.equal(numberIn('cards_title_length'), TITLE_LIMIT)
    assert.equal(numberIn('cards_body_length'), BODY_LIMIT)
    assert.equal(codePoints('é'), 1)
    assert.equal(draftProblem({ title: '', body: '' }), 'Title is required')
    assert.equal(validateTitle('A title').ok, true)
    assert.equal(validateBody('').ok, true)
    assert.equal(validateName('Notes').ok, true)
})

check('R.1', 'the three addresses are built from the folder and the card', () => {
    assert.equal(folderPath('f1'), '/folder/f1')
    assert.equal(folderPath('f1', 'c1'), '/folder/f1/c1')
    assert.equal(zenPath('f1'), '/zen/f1')
    assert.equal(zenPath('f1', 'c1'), '/zen/f1/c1')
    assert.equal(statsPath('f1'), '/stats/f1')
})

check('R.2', 'the folder id is the same in the ordinary view, the zen mode and the statistics', () => {
    assert.equal(parseFolderId('/folder/f1'), 'f1')
    assert.equal(parseFolderId('/folder/f1/c1'), 'f1')
    assert.equal(parseFolderId('/zen/f1'), 'f1')
    assert.equal(parseFolderId('/zen/f1/c1'), 'f1')
    assert.equal(parseFolderId('/stats/f1'), 'f1')
})

check('R.3', 'the root and an unknown address have no folder id', () => {
    assert.equal(parseFolderId('/'), null)
    assert.equal(parseFolderId('/settings'), null)
    assert.equal(parseFolderId(''), null)
})

function clientFiles(dir) {
    const found = []
    for (const name of readdirSync(dir)) {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) {
            found.push(...clientFiles(path))
        } else if (name.endsWith('.js') || name.endsWith('.jsx') || name.endsWith('.css')) {
            found.push(path)
        }
    }
    return found
}

function classTokens(source) {
    const names = new Set()
    const take = (raw) => {
        const literal = String(raw).replace(/\$\{[^}]*\}/g, ' ')
        for (const token of literal.split(/\s+/)) {
            if (token && !token.endsWith('-')) {
                names.add(token)
            }
        }
    }
    for (const match of source.matchAll(/className="([^"]*)"/g)) {
        take(match[1])
    }
    for (const match of source.matchAll(/className=\{`([^`]*)`\}/g)) {
        take(match[1])
    }
    for (const match of source.matchAll(/className=\{'([^']*)'\}/g)) {
        take(match[1])
    }
    return names
}

function cssClasses(source) {
    const names = new Set()
    for (const match of source.matchAll(/\.([A-Za-z_][\w-]*)/g)) {
        names.add(match[1])
    }
    return names
}

check('C.1', 'the empty state has its own class', () => {
    const css = readFileSync(resolve(__SOURCE_DIR__, 'client/src/views.css'), 'utf8')
    assert.match(css, /\.state--empty\b/)
})

check('C.2', 'the error state has its own class', () => {
    const css = readFileSync(resolve(__SOURCE_DIR__, 'client/src/views.css'), 'utf8')
    assert.match(css, /\.state--error\b/)
})

check('C.3', 'the file-view buttons have a background of their own', () => {
    const css = readFileSync(resolve(__SOURCE_DIR__, 'client/src/views/FileView.css'), 'utf8')
    assert.match(css, /\.file-view__button\b/)
})

check('C.4', 'an empty gallery has a class', () => {
    const css = readFileSync(resolve(__SOURCE_DIR__, 'client/src/components/ArcGallery.css'), 'utf8')
    assert.match(css, /\.arc-gallery--empty\b/)
})

check('C.5', 'every class written in the interface is defined in the style sheets', () => {
    const root = resolve(__SOURCE_DIR__, 'client/src')
    const files = clientFiles(root)
    const used = new Set()
    const defined = new Set()
    for (const path of files) {
        const source = readFileSync(path, 'utf8')
        if (path.endsWith('.css')) {
            for (const name of cssClasses(source)) {
                defined.add(name)
            }
        } else {
            for (const name of classTokens(source)) {
                used.add(name)
            }
        }
    }
    const missing = [...used].filter((name) => !defined.has(name)).sort()
    assert.deepEqual(missing, [], `Classes with no style: ${missing.join(', ')}`)
})

check('C.6', 'card dimensions stay safe at 360px and enlarge across breakpoints', () => {
    const narrow = rowSizeFor(360)
    const mid = rowSizeFor(720)
    const desk = rowSizeFor(1100)
    const wide = rowSizeFor(1280)
    assert.ok(narrow.w <= 270 && narrow.h >= 240, `Expected narrow size safe for 360px, got ${JSON.stringify(narrow)}`)
    assert.ok(narrow.w < mid.w && mid.w < desk.w && desk.w < wide.w)
    assert.ok(narrow.h < mid.h && mid.h < desk.h && desk.h < wide.h)
})

// --------------------------------------------------------- the review pass

check('U.12', 'the unmarked cards of a level are counted on their own', () => {
    const cards = [
        { mastery: 'mastered' },
        { mastery: 'unmastered' },
        { mastery: 'unmarked' },
        { mastery: 'unmarked' },
    ]
    assert.equal(unmarkedCount(cards), 2)
    assert.equal(unmarkedCount([]), 0)
    assert.equal(unmarkedCount(null), 0)
})

check('P.1', 'a pass is closed when every card of the level has been seen', () => {
    const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    assert.equal(passIsClosed(cards, new Set(['a', 'b'])), false)
    assert.equal(passIsClosed(cards, new Set(['a', 'b', 'c'])), true)
    // A card that left the level does not keep the pass open.
    assert.equal(passIsClosed([{ id: 'a' }], new Set(['a', 'b'])), true)
    // A level without cards is never closed.
    assert.equal(passIsClosed([], new Set(['a'])), false)
})

check('P.2', 'the sentence of a closed pass states the three numbers of the level', () => {
    const cards = [{ mastery: 'mastered' }, { mastery: 'unmastered' }, { mastery: 'unmarked' }]
    assert.equal(
        passSummaryText(cards),
        'You have been through 3 cards in this level: 1 mastered, 1 not mastered, 1 unmarked.',
    )
    assert.match(passSummaryText([{ mastery: 'mastered' }]), /1 card in this level/)
    assert.equal(passSummaryText([]), 'You have been through 0 cards in this level: 0 mastered, 0 not mastered, 0 unmarked.')
})

check('P.3', 'the first card of a state is the oldest card of the level with that state', () => {
    const cards = [
        { id: 'late', mastery: 'unmastered', created_at: '2026-11-03T00:00:00Z' },
        { id: 'early', mastery: 'unmastered', created_at: '2026-11-01T00:00:00Z' },
        { id: 'marked', mastery: 'mastered', created_at: '2026-11-02T00:00:00Z' },
    ]
    assert.equal(firstCardWithMastery(cards, 'unmastered').id, 'early')
    assert.equal(firstCardWithMastery(cards, 'mastered').id, 'marked')
    assert.equal(firstCardWithMastery(cards, 'unmarked'), null)
})

check('A.11', 'clearing the marks of a level calls the API with the folder', async () => {
    resetCalls()
    const result = await clearLevelMarks('f1')
    assert.equal(calls.length, 1)
    assert.equal(calls[0].name, 'api_clear_level_marks')
    assert.deepEqual(calls[0].params, { p_folder: 'f1' })
    assert.equal(result.error, undefined)
    assert.equal(result.cleared, 0)
    resetCalls()
})

check('U.13', 'the sentence of clearing states the number of marks and keeps the cards', () => {
    assert.equal(clearMarksText(12), 'This clears 12 marks in this level. The cards stay.')
    assert.equal(clearMarksText(1), 'This clears 1 mark in this level. The cards stay.')
})

check('V.7', 'the endpoint that clears the marks is defined, granted and documented', () => {
    const api = readFileSync(resolve(__SOURCE_DIR__, 'database', 'api.sql'), 'utf8')
    const policies = readFileSync(resolve(__SOURCE_DIR__, 'server', 'policies.sql'), 'utf8')
    const doc = readFileSync(resolve(__SOURCE_DIR__, 'API.md'), 'utf8')
    assert.match(api, /create or replace function api_clear_level_marks\(p_folder uuid\)/)
    assert.match(policies, /grant execute on function api_clear_level_marks\(uuid\) to authenticated;/)
    assert.match(doc, /api_clear_level_marks/)
})

check('P.4', 'zen mode picks the route item, then handed item, then oldest card without flashing', () => {
    const cards = [
        { id: 'c-late', created_at: '2026-11-03T00:00:00Z' },
        { id: 'c-early', created_at: '2026-11-01T00:00:00Z' },
        { id: 'c-mid', created_at: '2026-11-02T00:00:00Z' },
    ]
    assert.equal(resolveInitialIndex(cards, 'c-late', 'c-mid'), 0)
    assert.equal(resolveInitialIndex(cards, 'missing', 'c-mid'), 2)
    assert.equal(resolveInitialIndex(cards, null, 'c-mid'), 2)
    assert.equal(resolveInitialIndex(cards, null, null), 1)
    assert.equal(resolveInitialIndex([], 'c-late', 'c-mid'), 0)
})

// ---------------------------------------------------------------- accounts

check('AU.1', 'the sign-in form checks the email and the password before calling', async () => {
    const { authInputProblem } = await import('../client/src/auth.js')
    assert.match(authInputProblem('', 'secret1'), /email/)
    assert.match(authInputProblem('not-an-email', 'secret1'), /email/)
    assert.match(authInputProblem('a@example.com', '123'), /at least 6/)
    assert.equal(authInputProblem(' a@example.com ', 'secret1'), '')
})

check('AU.2', 'sign-in and registration call Supabase Auth with the trimmed email', async () => {
    const { register, signIn, signOut } = await import('../client/src/auth.js')
    const { authCalls, authStub, resetAuth } = await import('./stubs/supabase.js')
    resetAuth()
    const signedIn = await signIn(' a@example.com ', 'secret1')
    assert.equal(signedIn.session.user.email, 'a@example.com')
    assert.deepEqual(authCalls[0], {
        name: 'signInWithPassword',
        credentials: { email: 'a@example.com', password: 'secret1' },
    })
    const registered = await register('b@example.com', 'secret1')
    assert.equal(registered.needsConfirmation, false)
    authStub.signUpSession = null
    const waiting = await register('c@example.com', 'secret1')
    assert.equal(waiting.needsConfirmation, true)
    await signOut()
    assert.equal(authCalls.at(-1).name, 'signOut')
    resetAuth()
})

check('AU.3', 'auth failures become sentences a new user can act on', async () => {
    const { authErrorText, signIn } = await import('../client/src/auth.js')
    const { authStub, resetAuth } = await import('./stubs/supabase.js')
    assert.match(authErrorText({ message: 'Invalid login credentials' }), /do not match/)
    assert.match(authErrorText({ message: 'Email not confirmed' }), /Confirm your email/)
    assert.match(authErrorText({ message: 'User already registered' }), /already has an account/)
    resetAuth()
    authStub.signInError = { message: 'Invalid login credentials' }
    const failed = await signIn('a@example.com', 'wrong-pass')
    assert.match(failed.error.message, /do not match/)
    resetAuth()
})

check('AU.4', 'every endpoint requires a signed-in owner and filters on it', () => {
    const api = readFileSync(resolve(__SOURCE_DIR__, 'database', 'api.sql'), 'utf8')
    const endpoints = [
        'api_get_root', 'api_list_level', 'api_list_tree', 'api_delete_impact',
        'api_create_folder', 'api_rename_folder', 'api_delete_folder',
        'api_create_card', 'api_rename_card', 'api_update_card_body',
        'api_set_mastery', 'api_set_favorite', 'api_delete_card',
        'api_clear_level_marks',
    ]
    for (const name of endpoints) {
        const start = api.indexOf(`create or replace function ${name}(`)
        assert.notEqual(start, -1, `${name} is defined`)
        const body = api.slice(start, api.indexOf('\n$$;', start))
        assert.match(body, /api_require_user\(\)/, `${name} requires a user`)
        assert.match(body, /owner_id/, `${name} filters on owner_id`)
    }
    assert.match(api, /auth\.uid\(\)/)
    assert.match(api, /UNAUTHENTICATED/)
})

check('AU.5', 'only the authenticated role may execute the endpoints', () => {
    const policies = readFileSync(resolve(__SOURCE_DIR__, 'server', 'policies.sql'), 'utf8')
    assert.doesNotMatch(policies, /grant execute on function api_\w+\([^)]*\) to anon;/)
    assert.match(policies, /grant execute on function api_get_root\(\) to authenticated;/)
    assert.match(policies, /grant execute on function api_clear_level_marks\(uuid\) to authenticated;/)
    assert.match(policies, /revoke execute on function api_require_user\(\) from public;/)
})

check('AU.6', 'the schema gives every row an owner and one root per owner', () => {
    const schema = readFileSync(resolve(__SOURCE_DIR__, 'database', 'schema.sql'), 'utf8')
    assert.equal(schema.match(/owner_id uuid not null references auth\.users/g).length, 2)
    assert.match(schema, /folders_one_root_per_owner/)
})

check('AU.7', 'auth view styles follow the warm-paper design system without floating account overlays', () => {
    const css = readFileSync(resolve(__SOURCE_DIR__, 'client/src/views/AuthView.css'), 'utf8')
    const inputRule = css.slice(css.indexOf('.auth-form__input {'), css.indexOf('}', css.indexOf('.auth-form__input {')) + 1)
    assert.match(inputRule, /--rl-line-strong/)
    assert.match(inputRule, /--rl-surface-raised/)
    assert.match(css, /prefers-reduced-motion:\s*reduce/)
    assert.doesNotMatch(css, /\.app-account\b/)
})

check('AU.8', 'api_get_root handles unique_violation races directly in SQL', () => {
    const api = readFileSync(resolve(__SOURCE_DIR__, 'database', 'api.sql'), 'utf8')
    const start = api.indexOf('create or replace function api_get_root(')
    const body = api.slice(start, api.indexOf('\n$$;', start))
    assert.match(body, /exception when unique_violation then/)
})
