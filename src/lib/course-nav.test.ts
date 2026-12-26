import { describe, expect, it } from 'vitest'
import type { CourseDetail, OutlineLesson } from '@/types/course'
import {
    asVisitor,
    courseHref,
    flattenLessons,
    lessonHref,
    lessonNav,
    neighbours,
    publicLinks,
    resumeAt,
} from './course-nav'

const lesson = (id: number, slug: string): OutlineLesson => ({
    id,
    slug,
    title: slug,
    readingMinutes: 1,
    status: 'published',
    position: id,
    hasVideo: false,
})

const course = {
    sections: [
        { id: 1, title: 'A', position: 1, lessons: [lesson(1, 'a'), lesson(2, 'b')] },
        { id: 2, title: 'B', position: 2, lessons: [lesson(3, 'c')] },
    ],
} as CourseDetail

describe('course links', () => {
    it('encodes each slug once', () => {
        expect(courseHref('বাংলা')).toBe(`/courses/${encodeURIComponent('বাংলা')}`)
        expect(lessonHref('কোর্স', 'পাঠ')).toBe(
            `/courses/${encodeURIComponent('কোর্স')}/${encodeURIComponent('পাঠ')}`,
        )
    })

    it('lead to the public pages', () => {
        const links = publicLinks('node')
        expect(links.course).toBe('/courses/node')
        expect(links.lesson(lesson(1, 'a'))).toBe('/courses/node/a')
    })
})

describe('asVisitor', () => {
    it('leaves out drafts and the sections they leave empty', () => {
        const draft = { ...lesson(4, 'd'), status: 'draft' as const }
        const [first, second] = course.sections
        const withDrafts = {
            ...course,
            sections: [
                { ...first, lessons: [draft, ...first.lessons] },
                { ...second, lessons: [draft] },
            ],
        }
        expect(asVisitor(withDrafts).sections).toEqual([first])
        expect(withDrafts.sections).toHaveLength(2)
    })
})

describe('flattenLessons', () => {
    it('lists lessons in outline order', () => {
        expect(flattenLessons(course).map(({ slug }) => slug)).toEqual(['a', 'b', 'c'])
    })
})

describe('neighbours', () => {
    const slugs = (current: string) => {
        const { previous, next } = neighbours(course, current)
        return [previous?.slug ?? null, next?.slug ?? null]
    }

    it('crosses section borders', () => {
        expect(slugs('b')).toEqual(['a', 'c'])
        expect(slugs('c')).toEqual(['b', null])
    })

    it('has no previous for the first lesson and no next for the last', () => {
        expect(slugs('a')).toEqual([null, 'b'])
        expect(slugs('c')[1]).toBeNull()
    })

    it('has no neighbours for a lesson outside the outline', () => {
        expect(slugs('missing')).toEqual([null, null])
    })
})

describe('lessonNav', () => {
    it('links to the lessons around and to the course', () => {
        expect(lessonNav(course, 'c', publicLinks('node'))).toEqual({
            previous: { title: 'b', href: '/courses/node/b' },
            next: null,
            courseHref: '/courses/node',
        })
    })
})

describe('resumeAt', () => {
    const lessons = ['a', 'b', 'c', 'd'].map((slug, index) => lesson(index + 1, slug))
    const at = (...completed: number[]) => {
        const result = resumeAt(lessons, new Set(completed))
        return [result?.lesson.slug, result?.state]
    }

    it('starts at the first lesson', () => {
        expect(at()).toEqual(['a', 'start'])
    })

    it('resumes at the first lesson that is left', () => {
        expect(at(1, 3)).toEqual(['b', 'resume'])
        expect(at(2)).toEqual(['a', 'resume'])
    })

    it('starts over when everything is completed', () => {
        expect(at(1, 2, 3, 4)).toEqual(['a', 'again'])
    })

    it('ignores lessons that are not published any more', () => {
        expect(at(99)).toEqual(['a', 'start'])
        expect(at(1, 99)).toEqual(['b', 'resume'])
    })

    it('has nothing for a course without lessons', () => {
        expect(resumeAt([], new Set([1]))).toBeNull()
    })
})
