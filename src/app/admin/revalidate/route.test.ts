// @vitest-environment node
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { env } from '@/lib/env'
import { POST } from './route'

const revalidateTag = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidateTag }))

const fetchMock = vi.fn()

const send = (body: string, cookie = 'accessToken=abc; refreshToken=secret') =>
    POST(
        new NextRequest('http://localhost:5173/admin/revalidate', {
            method: 'POST',
            headers: cookie ? { cookie } : {},
            body,
        }),
    )

const COURSES = JSON.stringify({ tag: 'courses' })

describe('POST /admin/revalidate', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.stubGlobal('fetch', fetchMock)
        fetchMock.mockResolvedValue(new Response('{}', { status: 200 }))
    })

    afterEach(() => vi.unstubAllGlobals())

    it('expires the tag at once for a logged-in admin', async () => {
        expect((await send(COURSES)).status).toBe(204)
        expect(revalidateTag).toHaveBeenCalledExactlyOnceWith('courses', { expire: 0 })
    })

    it('forwards only the access token', async () => {
        await send(COURSES)
        const [url, init] = fetchMock.mock.calls[0]
        expect(url).toBe(`${env.backendApiUrl}/auth/self`)
        expect(init.headers).toEqual({ Authorization: 'Bearer abc' })
    })

    it('refuses a visitor without asking the backend', async () => {
        expect((await send(COURSES, '')).status).toBe(401)
        expect(fetchMock).not.toHaveBeenCalled()
        expect(revalidateTag).not.toHaveBeenCalled()
    })

    it('refuses a token the backend does not accept', async () => {
        fetchMock.mockResolvedValue(new Response('{}', { status: 401 }))
        expect((await send(COURSES)).status).toBe(401)
        expect(revalidateTag).not.toHaveBeenCalled()
    })

    it('says so when the backend cannot answer', async () => {
        fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'))
        expect((await send(COURSES)).status).toBe(503)
        fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }))
        expect((await send(COURSES)).status).toBe(503)
        expect(revalidateTag).not.toHaveBeenCalled()
    })

    it.each(['{"tag":"users"}', '{}', 'null', 'not json'])(
        'rejects the body %s',
        async (body) => {
            expect((await send(body)).status).toBe(400)
            expect(revalidateTag).not.toHaveBeenCalled()
        },
    )
})
