import { describe, expect, it } from 'vitest'
import type { LessonDetail } from '@/types/course'
import {
    toLessonCreateBody,
    toLessonFormValues,
    toLessonUpdateBody,
} from './lesson-form-values'

const lesson: LessonDetail = {
    id: 5,
    courseId: 1,
    sectionId: 2,
    title: 'Intro',
    slug: 'intro',
    content: 'Hello',
    youtubeVideoId: 'dQw4w9WgXcQ',
    readingMinutes: 1,
    status: 'draft',
    position: 1,
    publishedAt: null,
    createdAt: '',
    updatedAt: '',
}

describe('toLessonFormValues', () => {
    it('shows a saved video as a youtu.be URL', () => {
        expect(toLessonFormValues(lesson).youtubeUrl).toBe('https://youtu.be/dQw4w9WgXcQ')
    })

    it('leaves the URL blank without a video', () => {
        expect(toLessonFormValues({ ...lesson, youtubeVideoId: null }).youtubeUrl).toBe(
            '',
        )
    })
})

describe('toLessonCreateBody', () => {
    it('leaves a blank slug out and sends null for a blank video', () => {
        const values = { ...toLessonFormValues(), title: ' Intro ', content: 'Hello' }

        expect(toLessonCreateBody(values)).toEqual({
            title: 'Intro',
            content: 'Hello',
            youtubeUrl: null,
            status: 'draft',
        })
    })
})

describe('toLessonUpdateBody', () => {
    it('is empty when nothing changed, so an unchanged video is not sent', () => {
        expect(toLessonUpdateBody(toLessonFormValues(lesson), lesson)).toEqual({})
    })

    it('holds only the changed fields', () => {
        const values = {
            ...toLessonFormValues(lesson),
            content: 'Bye',
            youtubeUrl: ' https://youtu.be/aaaaaaaaaaa ',
        }

        expect(toLessonUpdateBody(values, lesson)).toEqual({
            content: 'Bye',
            youtubeUrl: 'https://youtu.be/aaaaaaaaaaa',
        })
    })

    it('sends null for a cleared video', () => {
        const values = { ...toLessonFormValues(lesson), youtubeUrl: '' }

        expect(toLessonUpdateBody(values, lesson)).toEqual({ youtubeUrl: null })
    })

    it('leaves a blank slug out', () => {
        const values = { ...toLessonFormValues(lesson), slug: '' }

        expect(toLessonUpdateBody(values, lesson)).toEqual({})
    })
})
