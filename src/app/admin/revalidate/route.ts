import { revalidateTag } from 'next/cache'
import type { NextRequest } from 'next/server'
import { env } from '@/lib/env'

const TAGS = ['courses', 'posts']
const TIMEOUT_MS = 5000

const readTag = async (request: NextRequest) => {
    const body: { tag?: unknown } | null = await request.json().catch(() => null)
    return TAGS.find((tag) => tag === body?.tag)
}

/** 200 if the backend accepts the token, 401 if it does not, 503 if it cannot say. */
const checkAdmin = async (token: string) => {
    try {
        const res = await fetch(`${env.backendApiUrl}/auth/self`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        if (res.ok) return 200
        return res.status === 401 ? 401 : 503
    } catch {
        return 503
    }
}

/**
 * Drops the cached public pages with a tag, so the next visitor waits for a new
 * one. Called by the admin panel after a save. Only for a logged-in admin, or
 * anyone could keep the cache empty.
 */
export const POST = async (request: NextRequest) => {
    const token = request.cookies.get('accessToken')?.value
    if (!token) return new Response(null, { status: 401 })

    const tag = await readTag(request)
    if (!tag) return new Response(null, { status: 400 })

    const status = await checkAdmin(token)
    if (status !== 200) return new Response(null, { status })

    revalidateTag(tag, { expire: 0 })
    return new Response(null, { status: 204 })
}
