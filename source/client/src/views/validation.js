// The limits of the client. They are the same numbers as the CHECK
// constraints of source/database/schema.sql.

export const TITLE_LIMIT = 120
export const BODY_LIMIT = 4000
export const NAME_LIMIT = 120

// The length of a text in code points, not in units of UTF-16.
export function codePoints(value) {
    return [...String(value ?? '')].length
}

// A folder name. Trimmed, not empty, at most 120 code points.
export function validateName(raw) {
    const name = String(raw ?? '').trim()
    if (name === '') {
        return { ok: false, error: 'Name is required' }
    }
    if (codePoints(name) > NAME_LIMIT) {
        return { ok: false, error: `Name must be at most ${NAME_LIMIT} characters` }
    }
    return { ok: true, name }
}

// A card title. Same limits as a folder name.
export function validateTitle(raw) {
    const title = String(raw ?? '').trim()
    if (title === '') {
        return { ok: false, error: 'Title is required' }
    }
    if (codePoints(title) > TITLE_LIMIT) {
        return { ok: false, error: `Title must be at most ${TITLE_LIMIT} characters` }
    }
    return { ok: true, value: title }
}

// A card body. It may be empty, and it is never longer than 4000 code points.
export function validateBody(raw) {
    const body = String(raw ?? '').trim()
    if (codePoints(body) > BODY_LIMIT) {
        return { ok: false, error: `Body must be at most ${BODY_LIMIT} characters` }
    }
    return { ok: true, value: body }
}

// The one sentence that says what is wrong with a draft, or '' when it is fine.
// A draft is { title, body }.
export function draftProblem(draft) {
    if (!draft) {
        return ''
    }
    const titleCheck = validateTitle(draft.title)
    if (!titleCheck.ok) {
        return titleCheck.error
    }
    const bodyCheck = validateBody(draft.body)
    if (!bodyCheck.ok) {
        return bodyCheck.error
    }
    return ''
}
