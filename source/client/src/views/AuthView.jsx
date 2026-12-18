// The sign-in page. It is the whole application until a session exists:
// every view needs the account's own tree, and the database refuses
// anonymous calls, so there is nothing to show before sign-in.
//
// Registering creates the account; the starter tree is built by
// api_get_root on the first signed-in load, so a new workspace opens with
// the example folders and cards instead of an empty screen.

import { useState } from 'react'
import { authInputProblem, register, signIn } from '../auth.js'
import './AuthView.css'

export default function AuthView({ theme = 'White', onToggleTheme = null }) {
    const [mode, setMode] = useState('sign-in')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [problem, setProblem] = useState('')
    const [notice, setNotice] = useState('')
    const [busy, setBusy] = useState(false)

    const isRegister = mode === 'register'
    const isDark = theme === 'Dark'

    function switchMode(next) {
        setMode(next)
        setProblem('')
        setNotice('')
    }

    async function submit(event) {
        event.preventDefault()
        const inputProblem = authInputProblem(email, password)
        if (inputProblem) {
            setProblem(inputProblem)
            return
        }
        setBusy(true)
        setProblem('')
        setNotice('')
        const result = isRegister
            ? await register(email, password)
            : await signIn(email, password)
        setBusy(false)
        if (result.error) {
            setProblem(result.error.message)
            return
        }
        if (result.needsConfirmation) {
            setNotice('Account created. Confirm your email address, then sign in.')
            setMode('sign-in')
        }
        // With a session, App hears the change and shows the workspace.
    }

    return (
        <main className="auth-view">
            <section className="auth-card" aria-labelledby="auth-title">
                <div className="auth-card__header">
                    <h1 className="auth-card__title" id="auth-title">ReviewLab</h1>
                    {onToggleTheme ? (
                        <button
                            type="button"
                            className="auth-card__theme"
                            role="switch"
                            aria-checked={isDark}
                            aria-label="Dark theme"
                            title={isDark ? 'Use White theme' : 'Use Dark theme'}
                            data-dark={isDark ? 'true' : 'false'}
                            onClick={() => onToggleTheme()}
                        >
                            <span className="auth-card__theme-knob" aria-hidden="true" />
                        </button>
                    ) : null}
                </div>
                <p className="auth-card__text">
                    {isRegister
                        ? 'Create an account. Your folders and cards are yours alone — no other account can see them.'
                        : 'Sign in to your own workspace. Your folders and cards are visible only to your account.'}
                </p>
                <form className="auth-form" onSubmit={submit} noValidate>
                    <label className="auth-form__label" htmlFor="auth-email">
                        Email
                    </label>
                    <input
                        className="auth-form__input"
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                    />
                    <label className="auth-form__label" htmlFor="auth-password">
                        Password
                    </label>
                    <input
                        className="auth-form__input"
                        id="auth-password"
                        type="password"
                        autoComplete={isRegister ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                    />
                    {problem ? (
                        <p className="auth-form__problem" role="alert">{problem}</p>
                    ) : null}
                    {notice ? (
                        <p className="auth-form__notice" role="status">{notice}</p>
                    ) : null}
                    <button className="auth-form__submit" type="submit" disabled={busy}>
                        {busy
                            ? 'Please wait…'
                            : isRegister
                                ? 'Create account'
                                : 'Sign in'}
                    </button>
                </form>
                <p className="auth-card__switch">
                    {isRegister ? 'Already have an account? ' : 'New to ReviewLab? '}
                    <button
                        type="button"
                        className="auth-card__switch-button"
                        onClick={() => switchMode(isRegister ? 'sign-in' : 'register')}
                    >
                        {isRegister ? 'Sign in' : 'Create an account'}
                    </button>
                </p>
            </section>
        </main>
    )
}
