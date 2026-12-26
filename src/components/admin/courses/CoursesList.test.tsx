import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminProviders } from '../AdminProviders'
import { CoursesList } from './CoursesList'

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    usePathname: () => '/admin/courses',
}))

const coursesApi = vi.hoisted(() => ({
    listCourses: vi.fn(),
    deleteCourse: vi.fn(),
}))
vi.mock('@/lib/admin/courses-api', () => coursesApi)

const trashApi = vi.hoisted(() => ({ restoreTrash: vi.fn() }))
vi.mock('@/lib/admin/trash-api', () => trashApi)

const course = {
    id: 3,
    title: 'Node basics',
    slug: 'node-basics',
    excerpt: null,
    coverImageUrl: null,
    status: 'published',
    publishedAt: '2026-11-01T00:00:00Z',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-02T00:00:00Z',
    lessonCount: 7,
    totalMinutes: 40,
}

const page = (data: unknown[]) => ({
    data,
    total: data.length,
    currentPage: 1,
    perPage: 10,
})

const renderList = () =>
    render(
        <AdminProviders>
            <CoursesList />
        </AdminProviders>,
    )

describe('CoursesList', () => {
    afterEach(() => {
        vi.clearAllMocks()
    })

    it('shows title, status and lesson count', async () => {
        coursesApi.listCourses.mockResolvedValue(page([course]))
        renderList()
        expect(await screen.findByRole('link', { name: 'Node basics' })).toHaveAttribute(
            'href',
            '/admin/courses/3/edit',
        )
        expect(screen.getByText('Published')).toBeInTheDocument()
        expect(screen.getByText('7 lessons')).toBeInTheDocument()
    })

    it('shows an empty state with a new course button', async () => {
        coursesApi.listCourses.mockResolvedValue(page([]))
        renderList()
        expect(await screen.findByText('No courses yet')).toBeInTheDocument()
        expect(
            screen.getAllByRole('link', { name: /new course/i }).length,
        ).toBeGreaterThan(0)
    })

    it('asks before moving a course to the trash, and can undo it', async () => {
        coursesApi.listCourses.mockResolvedValue(page([course]))
        coursesApi.deleteCourse.mockResolvedValue(undefined)
        renderList()
        await userEvent.click(
            await screen.findByRole('button', { name: 'Delete Node basics' }),
        )
        expect(
            await screen.findByText(
                'Its lessons go too. You can restore it, with student progress.',
            ),
        ).toBeInTheDocument()
        expect(coursesApi.deleteCourse).not.toHaveBeenCalled()
        await userEvent.click(screen.getByRole('button', { name: 'Move to trash' }))
        expect(coursesApi.deleteCourse).toHaveBeenCalledWith(3)

        trashApi.restoreTrash.mockResolvedValue(undefined)
        const loads = coursesApi.listCourses.mock.calls.length
        await userEvent.click(await screen.findByRole('button', { name: 'Undo' }))
        expect(trashApi.restoreTrash).toHaveBeenCalledWith([{ type: 'course', id: 3 }])
        expect(await screen.findByText('Restored')).toBeInTheDocument()
        await waitFor(() =>
            expect(coursesApi.listCourses.mock.calls.length).toBeGreaterThan(loads),
        )
    })

    it('goes to the last page when the only course on a later page is deleted', async () => {
        const all = Array.from({ length: 11 }, (_, index) => ({
            ...course,
            id: index + 1,
            title: `Course ${index + 1}`,
        }))
        coursesApi.listCourses.mockImplementation(
            async ({ currentPage }: { currentPage: number }) => ({
                data: all.slice((currentPage - 1) * 10, currentPage * 10),
                total: all.length,
                currentPage,
                perPage: 10,
            }),
        )
        coursesApi.deleteCourse.mockImplementation(async () => {
            all.pop()
        })
        renderList()
        await screen.findByRole('link', { name: 'Course 1' })
        await userEvent.click(screen.getByRole('button', { name: 'Next Page' }))
        await userEvent.click(
            await screen.findByRole('button', { name: 'Delete Course 11' }),
        )
        await userEvent.click(
            await screen.findByRole('button', { name: 'Move to trash' }),
        )

        expect(await screen.findByRole('link', { name: 'Course 1' })).toBeInTheDocument()
        expect(screen.queryByText('No courses yet')).not.toBeInTheDocument()
    })
})
