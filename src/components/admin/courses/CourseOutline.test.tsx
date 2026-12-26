import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUnsavedStore } from '@/lib/admin/unsaved-store'
import type { CourseDetail, OutlineLesson, OutlineSection } from '@/types/course'
import { AdminProviders } from '../AdminProviders'
import { CourseEditor } from './CourseEditor'

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    usePathname: () => '/admin/courses/3/edit',
}))

vi.mock('../blogs/MarkdownField', () => ({ MarkdownField: () => null }))

const coursesApi = vi.hoisted(() => ({
    getCourse: vi.fn(),
    updateCourse: vi.fn(),
    deleteCourse: vi.fn(),
    addSection: vi.fn(),
    renameSection: vi.fn(),
    deleteSection: vi.fn(),
    deleteLesson: vi.fn(),
    saveOutline: vi.fn(),
}))
vi.mock('@/lib/admin/courses-api', () => coursesApi)

const lesson = (id: number, title: string): OutlineLesson => ({
    id,
    title,
    slug: `lesson-${id}`,
    readingMinutes: 1,
    status: 'draft',
    position: id,
    hasVideo: false,
})

const first: OutlineSection = {
    id: 1,
    title: 'Basics',
    position: 1,
    lessons: [lesson(11, 'Install'), lesson(12, 'Run')],
}
const second: OutlineSection = { id: 2, title: 'Advanced', position: 2, lessons: [] }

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
    lessonCount: 2,
    totalMinutes: 2,
    sections: [first, second],
}

const httpError = (status: number, msg: string) => {
    const config = { headers: new AxiosHeaders() }
    return new AxiosError('fail', 'ERR', config, undefined, {
        status,
        data: { errors: [{ msg, location: 'server' }] },
        statusText: '',
        headers: {},
        config,
    })
}

const renderEditor = async () => {
    render(
        <AdminProviders>
            <CourseEditor id={3} />
        </AdminProviders>,
    )
    await screen.findByText('Install')
}

const click = (name: string | RegExp) =>
    userEvent.click(screen.getByRole('button', { name }))

describe('CourseOutline', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        coursesApi.getCourse.mockResolvedValue(course)
    })

    it('links to the lesson pages', async () => {
        await renderEditor()
        expect(screen.getByRole('link', { name: 'Install' })).toHaveAttribute(
            'href',
            '/admin/courses/3/lessons/11/edit',
        )
        expect(
            screen.getByRole('link', { name: 'Add lesson to Advanced' }),
        ).toHaveAttribute('href', '/admin/courses/3/lessons/new?section=2')
    })

    it('adds a section and shows it from the refetch', async () => {
        coursesApi.addSection.mockResolvedValue({ ...second, id: 4, title: 'Extra' })
        await renderEditor()
        coursesApi.getCourse.mockResolvedValue({
            ...course,
            sections: [first, second, { ...second, id: 4, title: 'Extra' }],
        })
        const input = screen.getByLabelText('New section title')
        await userEvent.type(input, ' Extra ')
        await click(/add section/i)

        expect(coursesApi.addSection).toHaveBeenCalledWith(3, 'Extra')
        expect(await screen.findByRole('heading', { name: 'Extra' })).toBeInTheDocument()
        expect(input).toHaveValue('')
    })

    it('renames a section', async () => {
        coursesApi.renameSection.mockResolvedValue({ ...first, title: 'Start' })
        await renderEditor()
        await click('Rename section Basics')
        const input = screen.getByLabelText('Section title')
        await userEvent.clear(input)
        await userEvent.type(input, 'Start{Enter}')
        expect(coursesApi.renameSection).toHaveBeenCalledWith(1, 'Start')
    })

    it('saves the new order when a lesson moves down, with moves disabled meanwhile', async () => {
        coursesApi.saveOutline.mockReturnValue(new Promise(() => {}))
        await renderEditor()
        await click('Move lesson Install down')

        expect(coursesApi.saveOutline).toHaveBeenCalledWith(3, [
            { ...first, lessons: [first.lessons[1], first.lessons[0]] },
            second,
        ])
        await waitFor(() =>
            expect(
                screen.getByRole('button', { name: 'Move section Basics down' }),
            ).toBeDisabled(),
        )
        expect(screen.getByRole('button', { name: 'Move lesson Run up' })).toBeDisabled()
    })

    it('saves the new order when a section moves up', async () => {
        coursesApi.saveOutline.mockResolvedValue(course)
        await renderEditor()
        await click('Move section Advanced up')
        expect(coursesApi.saveOutline).toHaveBeenCalledWith(3, [second, first])
    })

    it('moves a lesson to another section', async () => {
        coursesApi.saveOutline.mockResolvedValue(course)
        await renderEditor()
        fireEvent.mouseDown(
            screen.getByRole('combobox', { name: 'Move lesson Install to section' }),
        )
        // The lesson's own section is not offered.
        expect(screen.queryByTitle('Basics')).not.toBeInTheDocument()
        fireEvent.click(await screen.findByTitle('Advanced'))

        await waitFor(() =>
            expect(coursesApi.saveOutline).toHaveBeenCalledWith(3, [
                { ...first, lessons: [first.lessons[1]] },
                { ...second, lessons: [first.lessons[0]] },
            ]),
        )
    })

    it('has no "move to section" choice with only one section', async () => {
        coursesApi.getCourse.mockResolvedValue({ ...course, sections: [first] })
        await renderEditor()
        expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    })

    it('shows the fixed text on 409 and refetches the course', async () => {
        coursesApi.saveOutline.mockRejectedValue(httpError(409, 'other words'))
        await renderEditor()
        await click('Move lesson Install down')

        expect(
            await screen.findByText('The outline changed. Reload and try again.'),
        ).toBeInTheDocument()
        await waitFor(() => expect(coursesApi.getCourse).toHaveBeenCalledTimes(2))
    })

    it('shows another save error and keeps the server order', async () => {
        coursesApi.saveOutline.mockRejectedValue(httpError(500, 'Database down'))
        await renderEditor()
        await click('Move lesson Install down')

        expect(await screen.findByText('Database down')).toBeInTheDocument()
        const links = screen.getAllByRole('link', { name: /^(Install|Run)$/ })
        expect(links.map((link) => link.textContent)).toEqual(['Install', 'Run'])
    })

    it('asks before deleting a section', async () => {
        coursesApi.deleteSection.mockResolvedValue(undefined)
        await renderEditor()
        await click('Delete section Basics')
        expect(
            await screen.findByText(
                'This also deletes its lessons and student progress.',
            ),
        ).toBeInTheDocument()
        expect(coursesApi.deleteSection).not.toHaveBeenCalled()
        await click('Delete')
        expect(coursesApi.deleteSection).toHaveBeenCalledWith(1)
    })

    it('asks before deleting a lesson', async () => {
        coursesApi.deleteLesson.mockResolvedValue(undefined)
        await renderEditor()
        await click('Delete lesson Run')
        expect(
            await screen.findByText('Student progress on it is deleted too.'),
        ).toBeInTheDocument()
        expect(coursesApi.deleteLesson).not.toHaveBeenCalled()
        await click('Delete')
        expect(coursesApi.deleteLesson).toHaveBeenCalledWith(12)
    })

    it('keeps unsaved course details when the outline changes, even if the refetch fails', async () => {
        coursesApi.saveOutline.mockResolvedValue(course)
        await renderEditor()
        const title = screen.getByLabelText('Title')
        await userEvent.type(title, ' 2')
        coursesApi.getCourse.mockRejectedValue(httpError(500, 'Database down'))
        await click('Move lesson Install down')

        await waitFor(() => expect(coursesApi.getCourse).toHaveBeenCalledTimes(3), {
            timeout: 3000,
        })
        expect(screen.getByLabelText('Title')).toHaveValue('Node basics 2')
        expect(useUnsavedStore.getState().dirty).toBe(true)
    })

    it('asks before leaving for a lesson with unsaved details', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
        await renderEditor()
        await userEvent.type(screen.getByLabelText('Title'), ' 2')

        const allowed = fireEvent.click(screen.getByRole('link', { name: 'Install' }))

        expect(confirm).toHaveBeenCalled()
        expect(allowed).toBe(false)
        confirm.mockRestore()
    })
})
