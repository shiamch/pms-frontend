import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CourseDetail } from '@/types/course'
import { publicLinks } from '@/lib/course-nav'
import { CourseOutlineNav } from './CourseOutlineNav'

const lesson = { readingMinutes: 3, status: 'published', hasVideo: false } as const

const course = {
    slug: 'কোর্স',
    sections: [
        {
            id: 1,
            title: 'Basics',
            position: 1,
            lessons: [
                { ...lesson, id: 1, title: 'First', slug: 'first', position: 1 },
                { ...lesson, id: 2, title: 'দ্বিতীয়', slug: 'দ্বিতীয়', position: 2 },
            ],
        },
    ],
} as unknown as CourseDetail

describe('CourseOutlineNav', () => {
    it('marks only the current lesson', () => {
        render(
            <CourseOutlineNav
                course={course}
                links={publicLinks(course.slug)}
                showProgress
                currentSlug="দ্বিতীয়"
            />,
        )

        expect(screen.getByRole('link', { name: /দ্বিতীয়/ })).toHaveAttribute(
            'aria-current',
            'page',
        )
        expect(screen.getByRole('link', { name: /First/ })).not.toHaveAttribute(
            'aria-current',
        )
    })

    it('shows sections and links with encoded slugs', () => {
        render(
            <CourseOutlineNav
                course={course}
                links={publicLinks(course.slug)}
                showProgress
            />,
        )

        expect(screen.getByText('Basics')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /First/ })).toHaveAttribute(
            'href',
            `/courses/${encodeURIComponent('কোর্স')}/first`,
        )
    })
})
