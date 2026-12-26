const FALLBACK = '/courses'
// Only used to parse paths; never requested.
const BASE_URL = 'http://site.invalid'

// Browsers read a backslash as `/` and drop control characters.
const UNSAFE_CHARACTERS = /[\\\p{Cc}]/u
const ONE_LEADING_SLASH = /^\/(?!\/)/
const ADMIN_PATH = /^\/admin(\/|$)/i

const isSitePath = (path: string) =>
    ONE_LEADING_SLASH.test(path) && !UNSAFE_CHARACTERS.test(path)

/** The path without dots and percent-encoding. Throws when it is malformed. */
const decodedPath = (value: string) =>
    decodeURIComponent(new URL(value, BASE_URL).pathname)

const isSafe = (value: string) => {
    if (!isSitePath(value)) return false
    try {
        const decoded = decodedPath(value)
        if (!isSitePath(decoded) || ADMIN_PATH.test(decoded)) return false
        // Decoding can uncover more dots, as in `/courses/..%2Fadmin`.
        return !ADMIN_PATH.test(new URL(decoded, BASE_URL).pathname)
    } catch {
        return false
    }
}

/**
 * `value` unchanged when it is a path on the public site, otherwise `/courses`.
 * The backend applies the same rule before it redirects.
 */
export const safeReturnTo = (value: unknown): string =>
    typeof value === 'string' && isSafe(value) ? value : FALLBACK

/** The pages about signing in. */
export const AUTH_PATHS = [
    '/login',
    '/signup',
    '/signup/code',
    '/forgot-password',
    '/reset-password',
] as const

/** True on a page that is about signing in, so not one to come back to. */
export const isAuthPath = (path: string) =>
    (AUTH_PATHS as readonly string[]).includes(path)

/** Link to a page about signing in that leads back to `returnTo` afterwards. */
export const authHref = (path: (typeof AUTH_PATHS)[number], returnTo: string) =>
    `${path}?${new URLSearchParams({ returnTo })}`

/** Link to the sign-in page that leads back to `returnTo` afterwards. */
export const loginHref = (returnTo: string) => authHref('/login', returnTo)
