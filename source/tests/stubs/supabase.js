// A stand-in for source/client/src/supabase.js, so that the functions that
// talk to the API can be tested without a network and without a browser.
//
// Every call is recorded, so a test can check the name of the function and
// the arguments that the client sends.

export const calls = []

export const supabase = {
    rpc: async (name, params) => {
        calls.push({ name, params })
        return { data: null, error: null }
    },
}

export function resetCalls() {
    calls.length = 0
}

// The auth half of the client, recorded the same way. A test can set
// authResult to make sign-in fail or to make registration wait for an email
// confirmation.
export const authCalls = []
export const authStub = {
    session: null,
    signInError: null,
    signUpError: null,
    signUpSession: { user: { id: 'u1', email: 'a@example.com' } },
}

export function resetAuth() {
    authCalls.length = 0
    authStub.session = null
    authStub.signInError = null
    authStub.signUpError = null
    authStub.signUpSession = { user: { id: 'u1', email: 'a@example.com' } }
}

supabase.auth = {
    getSession: async () => ({ data: { session: authStub.session }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signInWithPassword: async (credentials) => {
        authCalls.push({ name: 'signInWithPassword', credentials })
        if (authStub.signInError) {
            return { data: { session: null }, error: authStub.signInError }
        }
        return { data: { session: { user: { id: 'u1', email: credentials.email } } }, error: null }
    },
    signUp: async (credentials) => {
        authCalls.push({ name: 'signUp', credentials })
        if (authStub.signUpError) {
            return { data: { session: null }, error: authStub.signUpError }
        }
        return { data: { session: authStub.signUpSession }, error: null }
    },
    signOut: async () => {
        authCalls.push({ name: 'signOut' })
        return { error: null }
    },
}
