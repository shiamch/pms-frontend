import MockAdapter from 'axios-mock-adapter'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { saveOutline } from './courses-api'
import { api } from './http'

describe('saveOutline', () => {
    let apiMock: MockAdapter

    beforeEach(() => {
        apiMock = new MockAdapter(api)
    })

    afterEach(() => {
        apiMock.restore()
    })

    it('sends the ids of sections and lessons in the given order', async () => {
        apiMock.onPut('/admin/courses/1/outline').reply(200, { id: 1 })
        const lesson = (id: number) => ({
            id,
            title: 'L',
            slug: 'l',
            readingMinutes: 1,
            status: 'draft' as const,
            position: 1,
            hasVideo: false,
        })

        const course = await saveOutline(1, [
            { id: 3, title: 'B', position: 2, lessons: [lesson(9), lesson(7)] },
            { id: 2, title: 'A', position: 1, lessons: [] },
        ])

        expect(course).toEqual({ id: 1 })
        expect(JSON.parse(apiMock.history.put[0].data)).toEqual({
            sections: [
                { id: 3, lessonIds: [9, 7] },
                { id: 2, lessonIds: [] },
            ],
        })
    })
})
