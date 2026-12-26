import { describe, expect, it } from 'vitest'
import type { CourseDetail } from '@/types/course'
import {
    toCourseCreateBody,
    toCourseFormValues,
    toCourseUpdateBody,
} from './course-form-values'

const course: CourseDetail = {
    id: 1,
    title: 'Node.js',
    slug: 'node-js',
    excerpt: 'Short',
    description: 'Long',
    coverImageUrl: 'https://example.com/cover.png',
    status: 'draft',
    publishedAt: null,
    createdAt: '',
    updatedAt: '',
    lessonCount: 0,
    totalMinutes: 0,
    sections: [],
}

describe('toCourseFormValues', () => {
    it('starts a new course as an empty draft', () => {
        expect(toCourseFormValues()).toEqual({
            title: '',
            slug: '',
            excerpt: '',
            description: '',
            coverImageUrl: '',
            status: 'draft',
        })
    })
})

describe('toCourseCreateBody', () => {
    it('leaves a blank slug out and sends null for blank optional fields', () => {
        const values = { ...toCourseFormValues(), title: '  Node.js  ' }

        expect(toCourseCreateBody(values)).toEqual({
            title: 'Node.js',
            excerpt: null,
            description: null,
            coverImageUrl: null,
            status: 'draft',
        })
    })

    it('sends a Bangla slug, trimmed and lowercased', () => {
        const values = { ...toCourseFormValues(), slug: ' আমার-Course ' }

        expect(toCourseCreateBody(values).slug).toBe('আমার-course')
    })
})

describe('toCourseUpdateBody', () => {
    it('is empty when nothing changed', () => {
        expect(toCourseUpdateBody(toCourseFormValues(course), course)).toEqual({})
    })

    it('holds only the changed fields', () => {
        const values = {
            ...toCourseFormValues(course),
            title: 'Node',
            status: 'published' as const,
        }

        expect(toCourseUpdateBody(values, course)).toEqual({
            title: 'Node',
            status: 'published',
        })
    })

    it('leaves a blank slug out', () => {
        const values = { ...toCourseFormValues(course), slug: ' ' }

        expect(toCourseUpdateBody(values, course)).toEqual({})
    })

    it('sends null for cleared optional fields', () => {
        const values = {
            ...toCourseFormValues(course),
            excerpt: '',
            description: '  ',
            coverImageUrl: '',
        }

        expect(toCourseUpdateBody(values, course)).toEqual({
            excerpt: null,
            description: null,
            coverImageUrl: null,
        })
    })
})
