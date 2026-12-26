import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }))

const backend = 'http://api.test/api/v1'

const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    })

const load = async () => {
    vi.resetModules()
    return import('./public-courses')
}

describe('public-courses', () => {
    const fetchMock = vi.fn()
    const requestedUrl = () => String(fetchMock.mock.calls[0][0])

    beforeEach(() => {
        vi.stubEnv('BACKEND_API_URL', backend)
        vi.stubGlobal('fetch', fetchMock)
    })

    afterEach(() => {
        fetchMock.mockReset()
        vi.unstubAllEnvs()
        vi.unstubAllGlobals()
    })

    it('lists courses with page, perPage and query', async () => {
        const page = { data: [], total: 0, currentPage: 2, perPage: 10 }
        fetchMock.mockResolvedValue(jsonResponse(page))
        const { listPublishedCourses } = await load()

        await expect(listPublishedCourses({ page: 2, q: ' node ' })).resolves.toEqual(
            page,
        )
        expect(requestedUrl()).toBe(`${backend}/courses?currentPage=2&perPage=10&q=node`)
    })

    it('returns null when the list request fails', async () => {
        const { listPublishedCourses } = await load()
        fetchMock.mockResolvedValueOnce(jsonResponse({}, 500))
        await expect(listPublishedCourses({})).resolves.toBeNull()
    })

    it('encodes a Bangla course slug exactly once', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ id: 1 }))
        const { getPublishedCourse } = await load()

        await expect(getPublishedCourse('বাংলা')).resolves.toEqual({ id: 1 })
        expect(requestedUrl()).toBe(`${backend}/courses/${encodeURIComponent('বাংলা')}`)
    })

    it('encodes both lesson slugs exactly once', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ id: 2 }))
        const { getPublishedLesson } = await load()

        await expect(getPublishedLesson('কোর্স', 'পাঠ')).resolves.toEqual({ id: 2 })
        expect(requestedUrl()).toBe(
            `${backend}/courses/${encodeURIComponent('কোর্স')}/lessons/${encodeURIComponent('পাঠ')}`,
        )
    })

    it.each(['course', 'lesson'])(
        'distinguishes a missing %s from errors',
        async (kind) => {
            const api = await load()
            const get = () =>
                kind === 'course'
                    ? api.getPublishedCourse('x')
                    : api.getPublishedLesson('x', 'y')
            fetchMock.mockResolvedValueOnce(jsonResponse({}, 404))
            await expect(get()).resolves.toBeNull()
            fetchMock.mockResolvedValueOnce(jsonResponse({}, 500))
            await expect(get()).resolves.toBe('error')
            fetchMock.mockRejectedValueOnce(new Error('down'))
            await expect(get()).resolves.toBe('error')
        },
    )
})
