import { create } from 'zustand'

/** Cache tags of the public pages. */
export type SiteTag = 'courses' | 'posts'

const TIMEOUT_MS = 5000

/** How many refreshes failed. The admin shell warns each time it goes up. */
export const useRefreshFailures = create<{ count: number }>()(() => ({ count: 0 }))

const requestRefresh = async (tag: SiteTag) => {
    try {
        const res = await fetch('/admin/revalidate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tag }),
            // Without a session the proxy redirects to the login page.
            redirect: 'error',
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        return res.ok
    } catch {
        return false
    }
}

/** Makes the public pages show the latest content. Never rejects. */
export const refreshSite = async (tag: SiteTag) => {
    if (await requestRefresh(tag)) return
    useRefreshFailures.setState(({ count }) => ({ count: count + 1 }))
}

/**
 * Refreshes the public pages once a change is saved, and returns its result. The
 * change counts as saved even if the refresh fails.
 */
export const thenRefresh = async <T>(tag: SiteTag, change: Promise<T>): Promise<T> => {
    const result = await change
    await refreshSite(tag)
    return result
}
