import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const backend = 'http://api.test/api/v1'

const load = async () => {
    vi.resetModules()
    return import('./student-api')
}

describe('student-api', () => {
    const fetchMock = vi.fn()

    beforeEach(() => {
        vi.stubEnv('NEXT_PUBLIC_BACKEND_API_URL', backend)
        vi.stubGlobal('fetch', fetchMock)
    })

    afterEach(() => {
        fetchMock.mockReset()
        vi.unstubAllEnvs()
        vi.unstubAllGlobals()
    })

    it('reads the signed-in student with the cookie', async () => {
        const student = { name: 'Rahim', email: 'r@example.com', avatarUrl: null }
        fetchMock.mockResolvedValue(Response.json({ student }))
        const { getStudent } = await load()

        await expect(getStudent()).resolves.toEqual(student)
        expect(fetchMock).toHaveBeenCalledWith(
            `${backend}/student/self`,
            expect.objectContaining({ credentials: 'include' }),
        )
    })

    it('returns null when nobody is signed in', async () => {
        fetchMock.mockResolvedValue(Response.json({ student: null }))
        const { getStudent } = await load()
        await expect(getStudent()).resolves.toBeNull()
    })

    it('encodes a Bangla course slug exactly once', async () => {
        fetchMock.mockResolvedValue(Response.json({ completedLessonIds: [3, 4] }))
        const { getProgress } = await load()

        await expect(getProgress('কোর্স')).resolves.toEqual([3, 4])
        expect(fetchMock.mock.calls[0][0]).toBe(
            `${backend}/student/courses/${encodeURIComponent('কোর্স')}/progress`,
        )
    })

    it.each([
        ['completeLesson', 'PUT', '/student/lessons/7/completion'],
        ['uncompleteLesson', 'DELETE', '/student/lessons/7/completion'],
        ['logoutStudent', 'POST', '/student/logout'],
    ] as const)('%s sends %s %s', async (name, method, path) => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
        const api = await load()

        await api[name](7)
        expect(fetchMock).toHaveBeenCalledWith(
            `${backend}${path}`,
            expect.objectContaining({ method, credentials: 'include' }),
        )
    })

    it('tells an ended session apart from other failures', async () => {
        const { completeLesson, SignedOutError } = await load()
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }))
        await expect(completeLesson(1)).rejects.toBeInstanceOf(SignedOutError)

        fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }))
        const failure = await completeLesson(1).catch((error: unknown) => error)
        expect(failure).toBeInstanceOf(Error)
        expect(failure).not.toBeInstanceOf(SignedOutError)
    })

    it('builds the Google link with returnTo encoded once', async () => {
        const { googleSignInUrl } = await load()
        const returnTo = `/courses/${encodeURIComponent('আ')}`
        const url = new URL(googleSignInUrl(returnTo))
        expect(url.origin + url.pathname).toBe(`${backend}/student-auth/google`)
        expect(url.searchParams.get('returnTo')).toBe(returnTo)
    })
})
