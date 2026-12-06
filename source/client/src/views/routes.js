// The route patterns. They are the only place where the shape of an address
// is written down. App.jsx gives them to Route.

export const FOLDER_PATTERN = '/folder/:folderId'
export const FOLDER_ITEM_PATTERN = '/folder/:folderId/:itemId'
export const ZEN_PATTERN = '/zen/:folderId'
export const ZEN_ITEM_PATTERN = '/zen/:folderId/:itemId'
export const STATS_PATTERN = '/stats/:folderId'

// The ordinary view. Without a card it is the level itself.
export function folderPath(folderId, cardId = null) {
    if (!folderId) {
        return FOLDER_PATTERN
    }
    if (!cardId) {
        return `/folder/${folderId}`
    }
    return `/folder/${folderId}/${cardId}`
}

// The zen mode. Without a card it is the level itself.
export function zenPath(folderId, cardId = null) {
    if (!cardId) {
        return `/zen/${folderId}`
    }
    return `/zen/${folderId}/${cardId}`
}

// The statistics of one level.
export function statsPath(folderId) {
    return `/stats/${folderId}`
}

// The folder of an address, whatever view it belongs to.
export function parseFolderId(pathname) {
    const match = String(pathname || '').match(/^\/(?:folder|zen|stats)\/([^/]+)/)
    return match ? match[1] : null
}
