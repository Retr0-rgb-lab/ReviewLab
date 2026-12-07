// Create, rename and delete folders and cards, and edit card content. Every
// write goes through the ReviewLab API, so the rules in the database hold.

import { apiSetFavorite, callApi } from '../api.js'
import { plural } from './treeHelpers.js'
import { validateBody, validateName } from './validation.js'

export async function createFolder(parentId, rawName) {
    // A new folder inside the given parent, named by the user.
    const result = validateName(rawName)
    if (!result.ok) {
        return { error: result.error }
    }
    const response = await callApi('api_create_folder', {
        p_parent: parentId,
        p_name: result.name,
    })
    if (response.error) {
        return { error: response.error }
    }
    return { folder: response.data }
}


export async function renameFolder(folderId, rawName) {
    // A renamed folder. The root folder may be renamed, but not deleted.
    const result = validateName(rawName)
    if (!result.ok) {
        return { error: result.error }
    }
    const response = await callApi('api_rename_folder', {
        p_id: folderId,
        p_name: result.name,
    })
    if (response.error) {
        return { error: response.error }
    }
    return { folder: response.data }
}


export async function createCard(folderId) {
    // A new card in the given folder. The API gives it the title "New page",
    // an empty body and the mastery "unmarked".
    const response = await callApi('api_create_card', { p_folder: folderId })
    if (response.error) {
        return { error: response.error }
    }
    return { card: response.data }
}

export async function renameCard(cardId, rawTitle) {
    // A card with a new title. The body is not touched.
    const result = validateName(rawTitle)
    if (!result.ok) {
        return { error: result.error }
    }
    const response = await callApi('api_rename_card', {
        p_id: cardId,
        p_title: result.name,
    })
    if (response.error) {
        return { error: response.error }
    }
    return { card: response.data }
}

export function removalConfirmText(folderCount, cardCount, kind = 'folder') {
    // One sentence for a card and for a folder. The dialog title already names
    // `kind`, so this sentence only states the two counts, including a zero.
    const folders = toCount(folderCount)
    const cards = toCount(cardCount)
    return `This removes ${plural(folders, 'folder')} and ${plural(cards, 'card')}.`
}

export async function deleteFolder(folderId, isRoot) {
    // A folder and everything below it. The root folder is refused here, so no
    // request is sent for it.
    if (isRoot) {
        return { error: 'The root folder cannot be deleted.' }
    }
    const response = await callApi('api_delete_folder', { p_id: folderId })
    if (response.error) {
        return { error: response.error }
    }
    return { deleted: true }
}

export async function deleteCard(cardId) {
    // One card, and nothing else.
    const response = await callApi('api_delete_card', { p_id: cardId })
    if (response.error) {
        return { error: response.error }
    }
    return { deleted: true }
}

export async function updateCardBody(cardId, rawBody) {
    // The body of a card, saved from the editor of the ordinary view. An empty
    // length is counted in code points.
    const checked = validateBody(rawBody)
    if (!checked.ok) {
        return { error: 'Body is too long. It must be at most 4000 characters.' }
    }
    const response = await callApi('api_update_card_body', {
        p_id: cardId,
        p_body: checked.value,
    })
    if (response.error) {
        return { error: response.error }
    }
    return { card: response.data }
}

export async function setMastery(cardId, mastery) {
    // The mastery of a card: unmarked, mastered or unmastered.
    if (!MASTERY_VALUES.includes(mastery)) {
        return { error: 'Mastery must be unmarked, mastered or unmastered.' }
    }
    const response = await callApi('api_set_mastery', {
        p_id: cardId,
        p_mastery: mastery,
    })
    if (response.error) {
        return { error: response.error }
    }
    return { card: response.data }
}

export function clearMarksText(count) {
    // One sentence for the confirmation of clearing a level. It states how
    // many marks go and that no card is removed, because the word "clear"
    // alone does not say what happens to the cards.
    return `This clears ${plural(toCount(count), 'mark')} in this level. The cards stay.`
}

export async function clearLevelMarks(folderId) {
    // Every marked card of one level goes back to unmarked. The cards of the
    // folders below the level keep their marks.
    const response = await callApi('api_clear_level_marks', { p_folder: folderId })
    if (response.error) {
        return { error: response.error }
    }
    return { cleared: toCount(response.data && response.data.cleared) }
}

export async function setFavorite(cardId, favorite) {
    // The favorite flag of a card: true or false. The flag sits on the card
    // next to the mastery, so changing it also moves the card to the top of the
    // search results.
    if (typeof favorite !== 'boolean') {
        return { error: 'Favorite must be true or false.' }
    }
    const response = await apiSetFavorite(cardId, favorite)
    if (response.error) {
        return { error: response.error }
    }
    return { card: response.data }
}

const MASTERY_VALUES = ['unmarked', 'mastered', 'unmastered']

function toCount(value) {
    const count = Number(value)
    if (!Number.isFinite(count) || count < 0) {
        return 0
    }
    return Math.trunc(count)
}

