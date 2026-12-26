import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CourseDetail, CourseSummary } from '@/types/course'
import { self, stubStudentBackend, testStudent } from '@/test/student-backend'
import { HomeCourses } from './HomeCourses'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

const summary = (id: number): CourseSummary => ({
    id,
    title: `Course ${id}`,
    slug: `course-${id}`,
    excerpt: null,
    coverImageUrl: null,
    status: 'published',
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    lessonCount: 1,
    totalMinutes: 5,
})

const list = (count: number) => ({
    data: Array.from({ length: Math.min(count, 10) }, (_, index) => summary(index + 1)),
    total: count,
    currentPage: 1,
    perPage: 10,
})

const featured: CourseDetail = {
    ...summary(1),
    description: null,
    sections: [
        {
            id: 1,
            title: 'শুরু করা',
            position: 1,
            lessons: [
                {
                    id: 1,
                    title: 'Variable',
                    slug: 'variable',
                    readingMinutes: 5,
                    status: 'published',
                    position: 1,
                    hasVideo: false,
                },
            ],
        },
    ],
}

describe('HomeCourses', () => {
    it('shows the lessons of the only course', () => {
        render(<HomeCourses result={list(1)} featured={featured} />)
        expect(screen.getByRole('link', { name: /^১.*Variable/ })).toHaveAttribute(
            'href',
            '/courses/course-1/variable',
        )
        expect(screen.getByRole('link', { name: 'প্রথম lesson শুরু করুন' })).toHaveAttribute(
            'href',
            '/courses/course-1/variable',
        )
    })

    it('shows a normal card when the only course could not be loaded', () => {
        render(<HomeCourses result={list(1)} featured={null} />)
        expect(screen.getByRole('link', { name: 'Course 1' })).toHaveAttribute(
            'href',
            '/courses/course-1',
        )
    })

    it('shows six courses and a link to the rest', () => {
        render(<HomeCourses result={list(7)} featured={null} />)
        expect(screen.getAllByRole('article')).toHaveLength(6)
        expect(screen.getByRole('link', { name: 'সব course দেখুন' })).toHaveAttribute(
            'href',
            '/courses',
        )
    })

    it('has no such link when all are shown', () => {
        render(<HomeCourses result={list(6)} featured={null} />)
        expect(screen.queryByText('সব course দেখুন')).not.toBeInTheDocument()
    })

    it('says so when there is nothing or the backend is down', () => {
        const { rerender } = render(<HomeCourses result={list(0)} featured={null} />)
        expect(screen.getByText('এখনো কোনো course নেই।')).toBeInTheDocument()
        rerender(<HomeCourses result={null} featured={null} />)
        expect(screen.getByRole('alert')).toBeInTheDocument()
    })
})

describe('SignInBand', () => {
    const renderBand = async () => {
        vi.resetModules()
        const { StudentProvider } = await import('@/lib/student/StudentProvider')
        const { SignInBand } = await import('./SignInBand')
        render(
            <StudentProvider>
                <SignInBand />
            </StudentProvider>,
        )
    }

    afterEach(() => vi.unstubAllGlobals())

    it('leads a visitor to sign-in and back', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderBand()
        expect(screen.getByRole('link', { name: 'Sign in করুন' })).toHaveAttribute(
            'href',
            '/login?returnTo=%2F',
        )
    })

    it('is gone for a signed-in student', async () => {
        stubStudentBackend({ 'GET /self': self(testStudent) })
        await renderBand()
        await vi.waitFor(() =>
            expect(screen.queryByText('Sign in করুন')).not.toBeInTheDocument(),
        )
    })
})
