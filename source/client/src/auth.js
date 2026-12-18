import { supabase } from './supabase.js'

// Accounts come from Supabase Auth. This module is the only place that talks
// to it: the session, sign in, register and sign out. The data itself is
// isolated in the database — every API function filters on the owner_id of
// the signed-in account — so nothing here filters rows.

export const PASSWORD_MIN_LENGTH = 6

// The checks the sign-in form runs before it calls the server. The server
// checks again; these only save a round trip and give a clear sentence.
export function authInputProblem(email, password) {
    const trimmed = typeof email === 'string' ? email.trim() : ''
    if (trimmed === '') {
        return 'Enter your email address.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return 'That email address does not look complete.'
    }
    if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
        return `The password needs at least ${PASSWORD_MIN_LENGTH} characters.`
    }
    return ''
}

// A sentence for a failed auth call. The server message is shown as it is,
// except for the two failures a new user meets first.
export function authErrorText(error) {
    const message = (error && error.message) || ''
    if (/invalid login credentials/i.test(message)) {
        return 'That email and password do not match an account.'
    }
    if (/email not confirmed/i.test(message)) {
        return 'Confirm your email address first, then sign in.'
    }
    if (/already registered/i.test(message)) {
        return 'That email already has an account. Sign in instead.'
    }
    return message || 'The sign-in could not be completed.'
}

export async function currentSession() {
    const { data, error } = await supabase.auth.getSession()
    if (error) {
        return null
    }
    return data.session
}

// Calls back with the session whenever it changes: sign in, sign out, token
// refresh, or a session restored from storage. Returns the unsubscribe.
export function onSessionChange(callback) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        callback(session)
    })
    return () => data.subscription.unsubscribe()
}

export async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
    })
    if (error) {
        return { error: { message: authErrorText(error) } }
    }
    return { session: data.session }
}

// Registering may or may not sign the user in at once: a project that asks
// for email confirmation returns no session until the address is confirmed.
// The caller shows the notice in that case.
export async function register(email, password) {
    const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
    })
    if (error) {
        return { error: { message: authErrorText(error) } }
    }
    return { session: data.session, needsConfirmation: !data.session }
}

export async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) {
        return { error: { message: authErrorText(error) } }
    }
    return {}
}
