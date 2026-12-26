'use client'

import { useSyncExternalStore } from 'react'

const KEY = 'pendingEmail'

/** Keeps the email a code was sent to, only to show it on the next page. */
export const rememberEmail = (email: string) => {
    try {
        sessionStorage.setItem(KEY, email)
    } catch {
        // Storage can be off. The next page works without it.
    }
}

/** The email a code was sent to, or null. */
export const rememberedEmail = () => {
    try {
        return sessionStorage.getItem(KEY)
    } catch {
        return null
    }
}

/** Forgets the email a code was sent to. */
export const forgetEmail = () => {
    try {
        sessionStorage.removeItem(KEY)
    } catch {
        // Nothing was kept.
    }
}

const subscribe = () => () => {}

/** `rememberedEmail` for a component; null on the server. */
export const useRememberedEmail = () =>
    useSyncExternalStore(subscribe, rememberedEmail, () => null)
