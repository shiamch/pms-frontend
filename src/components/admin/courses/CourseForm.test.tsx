import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUnsavedStore } from '@/lib/admin/unsaved-store'
import type { CourseDetail } from '@/types/course'
import { AdminProviders } from '../AdminProviders'
import { CourseForm } from './CourseForm'

const replace = vi.fn()
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace }),
    usePathname: () => '/admin/courses/new',
}))

vi.mock('../blogs/MarkdownField', () => ({
    MarkdownField: ({
        value,
        onChange,
    }: {
        value?: string
        onChange?: (v: string) => void
    }) => (
        <textarea
            aria-label="Description"
            value={value ?? ''}
            onChange={(e) => onChange?.(e.target.value)}
        />
    ),
}))

const coursesApi = vi.hoisted(() => ({
    createCourse: vi.fn(),
    updateCourse: vi.fn(),
    deleteCourse: vi.fn(),
}))
vi.mock('@/lib/admin/courses-api', () => coursesApi)

const course: CourseDetail = {
    id: 3,
    title: 'Node basics',
    slug: 'node-basics',
    excerpt: null,
    description: null,
    coverImageUrl: null,
    status: 'draft',
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    lessonCount: 0,
    totalMinutes: 0,
    sections: [],
}

const validationError = (path: string, msg: string) => {
    const config = { headers: new AxiosHeaders() }
    return new AxiosError('fail', 'ERR', config, undefined, {
        status: 400,
        data: { errors: [{ type: 'field', path, msg, location: 'body' }] },
        statusText: '',
        headers: {},
        config,
    })
}

const renderForm = (saved?: CourseDetail) =>
    render(
        <AdminProviders>
            <CourseForm course={saved} />
        </AdminProviders>,
    )

const save = () => userEvent.click(screen.getAllByRole('button', { name: /save/i })[0])

describe('CourseForm', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('accepts a Bangla slug and opens the editor of the new course', async () => {
        coursesApi.createCourse.mockResolvedValue({ ...course, id: 9, slug: 'নোড-শিখি' })
        renderForm()
        fireEvent.change(screen.getByLabelText('Title'), {
            target: { value: 'নোড শিখি' },
        })
        fireEvent.change(screen.getByLabelText('Slug'), {
            target: { value: 'নোড-শিখি' },
        })
        await save()

        await waitFor(() => expect(replace).toHaveBeenCalledWith('/admin/courses/9/edit'))
        expect(coursesApi.createCourse).toHaveBeenCalledWith({
            title: 'নোড শিখি',
            slug: 'নোড-শিখি',
            excerpt: null,
            description: null,
            coverImageUrl: null,
            status: 'draft',
        })
    })

    // Next keeps a left page's state, so the "new" form must not keep what was saved.
    it('empties the new course form once the course is created', async () => {
        coursesApi.createCourse.mockResolvedValue({ ...course, id: 9 })
        renderForm()
        await userEvent.type(screen.getByLabelText('Title'), 'Node basics')
        await save()

        await waitFor(() => expect(replace).toHaveBeenCalled())
        expect(screen.getByLabelText('Title')).toHaveValue('')
        expect(useUnsavedStore.getState().dirty).toBe(false)
    })

    it('rejects a slug with spaces', async () => {
        renderForm()
        await userEvent.type(screen.getByLabelText('Title'), 'x')
        await userEvent.type(screen.getByLabelText('Slug'), 'two words')
        await save()
        expect(
            await screen.findByText('Use letters, numbers and single dashes only'),
        ).toBeInTheDocument()
        expect(coursesApi.createCourse).not.toHaveBeenCalled()
    })

    it('shows a backend error on the cover image field', async () => {
        coursesApi.updateCourse.mockRejectedValue(
            validationError('coverImageUrl', 'Cover image must be an https URL'),
        )
        renderForm(course)
        const cover = screen.getByLabelText('Cover image URL')
        await userEvent.type(cover, 'http://x.test/a.png')
        await save()

        expect(
            await screen.findByText('Cover image must be an https URL'),
        ).toBeInTheDocument()
        expect(cover).toHaveAttribute('aria-invalid', 'true')
        expect(cover).toHaveValue('http://x.test/a.png')
    })

    it('locks the slug of a published course', () => {
        renderForm({ ...course, status: 'published' })
        expect(screen.getByLabelText('Slug')).toBeDisabled()
        expect(screen.getByRole('button', { name: /edit slug/i })).toBeInTheDocument()
    })
})
