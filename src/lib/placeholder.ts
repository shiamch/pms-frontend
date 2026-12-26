import { connection } from 'next/server'

/** Stands in for a slug at build time: Cache Components needs at least one param. */
export const PLACEHOLDER_SLUG = '__placeholder__'

/**
 * Stops the build-time prerender of the placeholder before it fetches anything.
 * A fetch there would be shared between course routes as a short-lived cache
 * entry, which Next.js then reports as an unexpected cache miss.
 */
export const deferPlaceholder = async (slug: string) => {
    if (slug === PLACEHOLDER_SLUG) await connection()
}
