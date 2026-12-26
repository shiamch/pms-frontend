import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { confirmLeave, useUnsavedStore } from '@/lib/admin/unsaved-store'
import type { CourseDetail } from '@/types/course'
import { AdminProviders } from '../AdminProviders'
import { CourseForm } from './CourseForm'
import { useDraftStore } from './draft-store'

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
    getCourse: vi.fn(),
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

const httpError = (status: number, error: object) => {
    const config = { headers: new AxiosHeaders() }
    return new AxiosError('fail', 'ERR', config, undefined, {
        status,
        data: { errors: [error] },
        statusText: '',
        headers: {},
        config,
    })
}

const validationError = (path: string, msg: string) =>
    httpError(400, { type: 'field', path, msg, location: 'body' })

const renderForm = (saved?: CourseDetail) =>
    render(
        <AdminProviders>
            <CourseForm course={saved} />
        </AdminProviders>,
    )

const save = () => userEvent.click(screen.getAllByRole('button', { name: /save/i })[0])

describe('CourseForm', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        useDraftStore.setState({ drafts: {} })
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

    const description = () => screen.getByLabelText('Description')
    const dirty = () => useUnsavedStore.getState().dirty
    const typeDescription = (value: string) =>
        fireEvent.change(description(), { target: { value } })

    it('allows no typing while the course is being created', async () => {
        coursesApi.createCourse.mockReturnValue(new Promise(() => {}))
        renderForm()
        await userEvent.type(screen.getByLabelText('Title'), 'x')
        await save()

        await waitFor(() => expect(screen.getByLabelText('Title')).toBeDisabled())
        expect(description()).toBeDisabled()
        expect(screen.getByLabelText('Excerpt')).toBeDisabled()
    })

    it('allows no slug typing while a save is running', async () => {
        coursesApi.updateCourse.mockReturnValue(new Promise(() => {}))
        renderForm(course)
        fireEvent.click(screen.getByLabelText('Published'))
        await save()

        await waitFor(() => expect(screen.getByLabelText('Slug')).toBeDisabled())
        expect(screen.getByLabelText('Title')).toBeEnabled()
    })

    it.each([
        ['new course', undefined],
        ['course', course],
    ])('keeps the text of a %s left without a warning', (_, saved) => {
        const { unmount } = renderForm(saved)
        typeDescription('Left behind')
        unmount()

        renderForm(saved)
        expect(description()).toHaveValue('Left behind')
        expect(dirty()).toBe(true)
    })

    it.each([
        ['new course', undefined],
        ['course', course],
    ])('forgets the text of a %s after a confirmed leave', (_, saved) => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
        const { unmount } = renderForm(saved)
        typeDescription('Not wanted')
        act(() => {
            confirmLeave()
        })
        expect(description()).toHaveValue('')
        unmount()

        renderForm(saved)
        expect(description()).toHaveValue('')
        expect(dirty()).toBe(false)
        confirm.mockRestore()
    })

    it('keeps the texts of two courses apart', () => {
        const { unmount } = renderForm(course)
        typeDescription('For three')
        unmount()

        renderForm({ ...course, id: 4 })
        expect(description()).toHaveValue('')
    })

    it('keeps the typed text on 409 until the latest version is loaded', async () => {
        const changed = 'This changed elsewhere since you opened it.'
        coursesApi.updateCourse.mockRejectedValue(
            httpError(409, { msg: changed, location: 'server' }),
        )
        coursesApi.getCourse.mockResolvedValue({
            ...course,
            description: 'Newer',
            updatedAt: '2026-11-02T00:00:00Z',
        })
        renderForm(course)
        typeDescription('Mine')
        await save()

        expect(await screen.findByText(changed)).toBeInTheDocument()
        expect(coursesApi.updateCourse).toHaveBeenCalledWith(3, {
            description: 'Mine',
            expectedUpdatedAt: course.updatedAt,
        })
        expect(description()).toHaveValue('Mine')
        expect(dirty()).toBe(true)

        await userEvent.click(screen.getByRole('button', { name: 'Load latest version' }))
        await userEvent.click(
            await screen.findByRole('button', { name: 'Discard my text' }),
        )
        await waitFor(() => expect(description()).toHaveValue('Newer'))
        expect(dirty()).toBe(false)
    })
})
