import MockAdapter from 'axios-mock-adapter'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as blogs from './blogs-api'
import * as courses from './courses-api'
import { api } from './http'
import { restoreTrash } from './trash-api'

const fetchMock = vi.fn()
const text = { title: 'T', content: 'C' }

describe('changes the public site shows', () => {
    let apiMock: MockAdapter

    beforeEach(() => {
        apiMock = new MockAdapter(api)
        fetchMock.mockReset().mockResolvedValue({ ok: true })
        vi.stubGlobal('fetch', fetchMock)
    })

    afterEach(() => {
        apiMock.restore()
        vi.unstubAllGlobals()
    })

    const refreshed = () =>
        fetchMock.mock.calls.map(([url, init]) => [url, JSON.parse(init.body).tag])

    it.each<[string, string, () => Promise<unknown>]>([
        ['createCourse', 'courses', () => courses.createCourse({ title: 'T' })],
        ['updateCourse', 'courses', () => courses.updateCourse(1, { title: 'T' })],
        ['deleteCourse', 'courses', () => courses.deleteCourse(1)],
        ['addSection', 'courses', () => courses.addSection(1, 'T')],
        ['renameSection', 'courses', () => courses.renameSection(1, 'T')],
        ['deleteSection', 'courses', () => courses.deleteSection(1)],
        ['saveOutline', 'courses', () => courses.saveOutline(1, [])],
        ['bulkLessons', 'courses', () => courses.bulkLessons(1, 'publish', [1])],
        ['createLesson', 'courses', () => courses.createLesson(1, text)],
        ['updateLesson', 'courses', () => courses.updateLesson(1, text)],
        ['deleteLesson', 'courses', () => courses.deleteLesson(1)],
        [
            'restoreTrash',
            'courses',
            () =>
                restoreTrash([
                    { type: 'lesson', id: 1 },
                    { type: 'lesson', id: 2 },
                ]),
        ],
        ['createBlog', 'posts', () => blogs.createBlog(text)],
        ['updateBlog', 'posts', () => blogs.updateBlog(1, text)],
        ['deleteBlog', 'posts', () => blogs.deleteBlog(1)],
    ])('%s refreshes %s once', async (_name, tag, change) => {
        apiMock.onAny().reply(200, {})
        await change()
        expect(refreshed()).toEqual([['/admin/revalidate', tag]])
    })

    it('restores in order and refreshes what is back after a failure', async () => {
        apiMock.onPost('/admin/trash/lesson/1/restore').reply(204)
        apiMock.onPost('/admin/trash/lesson/2/restore').reply(409)
        const items = [1, 2, 3].map((id) => ({ type: 'lesson' as const, id }))
        await expect(restoreTrash(items)).rejects.toThrow()
        expect(apiMock.history.post.map(({ url }) => url)).toEqual([
            '/admin/trash/lesson/1/restore',
            '/admin/trash/lesson/2/restore',
        ])
        expect(refreshed()).toHaveLength(1)
    })
})
