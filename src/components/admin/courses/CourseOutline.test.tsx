import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUnsavedStore } from '@/lib/admin/unsaved-store'
import type { CourseDetail, OutlineLesson, OutlineSection } from '@/types/course'
import { AdminProviders } from '../AdminProviders'
import { CourseEditor } from './CourseEditor'
import { CourseOutline } from './CourseOutline'
import { draftKeys, useDraftStore, writeDraft } from './draft-store'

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
    bulkLessons: vi.fn(),
}))
vi.mock('@/lib/admin/courses-api', () => coursesApi)

const trashApi = vi.hoisted(() => ({ restoreTrash: vi.fn() }))
vi.mock('@/lib/admin/trash-api', () => trashApi)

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

const deferred = <T,>() => {
    let resolve: (value: T) => void = () => {}
    const promise = new Promise<T>((done) => {
        resolve = done
    })
    return { promise, resolve }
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

const lessonOrder = () =>
    screen
        .getAllByRole('link', { name: /^(Install|Run)$/ })
        .map((link) => link.textContent)

describe('CourseOutline', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        useDraftStore.setState({ drafts: {} })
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
        expect(lessonOrder()).toEqual(['Install', 'Run'])
    })

    it('asks before moving a section to the trash', async () => {
        coursesApi.deleteSection.mockResolvedValue(undefined)
        await renderEditor()
        await click('Delete section Basics')
        expect(
            await screen.findByText(
                'Its lessons go too. You can restore it, with student progress.',
            ),
        ).toBeInTheDocument()
        expect(coursesApi.deleteSection).not.toHaveBeenCalled()
        await click('Move to trash')
        expect(coursesApi.deleteSection).toHaveBeenCalledWith(1)
    })

    it('asks before moving a lesson to the trash', async () => {
        coursesApi.deleteLesson.mockResolvedValue(undefined)
        await renderEditor()
        await click('Delete lesson Run')
        expect(
            await screen.findByText('You can restore it, with student progress.'),
        ).toBeInTheDocument()
        expect(coursesApi.deleteLesson).not.toHaveBeenCalled()
        await click('Move to trash')
        expect(coursesApi.deleteLesson).toHaveBeenCalledWith(12)
    })

    it('shows the order the save returned, without needing a refetch', async () => {
        const moved = { ...first, lessons: [first.lessons[1], first.lessons[0]] }
        coursesApi.saveOutline.mockResolvedValue({
            ...course,
            sections: [moved, second],
        })
        await renderEditor()
        coursesApi.getCourse.mockRejectedValue(httpError(500, 'Database down'))
        await click('Move lesson Install down')

        await waitFor(() => expect(lessonOrder()).toEqual(['Run', 'Install']))
        await waitFor(() =>
            expect(
                screen.getByRole('button', { name: 'Move lesson Run down' }),
            ).toBeEnabled(),
        )
        expect(screen.queryByText(/could not be reloaded/)).not.toBeInTheDocument()
    })

    it('keeps a saved order when an older response arrives later', async () => {
        const moved = { ...first, lessons: [first.lessons[1], first.lessons[0]] }
        const older = deferred<CourseDetail>()
        coursesApi.saveOutline.mockResolvedValue({ ...course, sections: [moved, second] })
        const client = new QueryClient()
        render(
            <AdminProviders>
                <QueryClientProvider client={client}>
                    <CourseEditor id={3} />
                </QueryClientProvider>
            </AdminProviders>,
        )
        await screen.findByText('Install')
        coursesApi.getCourse.mockReturnValue(older.promise)
        act(() => {
            void client.refetchQueries({ queryKey: ['course', 3] })
        })
        await click('Move lesson Install down')
        await waitFor(() => expect(lessonOrder()).toEqual(['Run', 'Install']))

        await act(async () => older.resolve(course))
        await new Promise((done) => setTimeout(done, 50))
        expect(lessonOrder()).toEqual(['Run', 'Install'])
    })

    it('keeps the outline when a details save answers with an older one', async () => {
        const moved = { ...first, lessons: [first.lessons[1], first.lessons[0]] }
        const details = deferred<CourseDetail>()
        coursesApi.updateCourse.mockReturnValue(details.promise)
        coursesApi.saveOutline.mockResolvedValue({ ...course, sections: [moved, second] })
        await renderEditor()
        await userEvent.type(screen.getByLabelText('Title'), ' 2')
        await click(/save changes/i)
        await waitFor(() => expect(coursesApi.updateCourse).toHaveBeenCalled())
        await click('Move lesson Install down')
        await waitFor(() => expect(lessonOrder()).toEqual(['Run', 'Install']))

        details.resolve({ ...course, title: 'Node basics 2' })
        expect(await screen.findByText('Course saved')).toBeInTheDocument()
        expect(lessonOrder()).toEqual(['Run', 'Install'])
    })

    it('says a saved change could not be reloaded and locks the outline until it is', async () => {
        const extra = { ...second, id: 4, title: 'Extra' }
        coursesApi.addSection.mockResolvedValue(extra)
        await renderEditor()
        await userEvent.type(screen.getByLabelText('Title'), ' 2')
        coursesApi.getCourse.mockRejectedValue(httpError(500, 'Database down'))
        await userEvent.type(screen.getByLabelText('New section title'), 'Extra')
        await click(/add section/i)

        expect(
            await screen.findByText(
                'Saved, but the outline could not be reloaded.',
                {},
                { timeout: 3000 },
            ),
        ).toBeInTheDocument()
        for (const name of [
            'Move lesson Install down',
            'Move section Basics down',
            'Delete lesson Run',
            'Delete section Basics',
            'Rename section Basics',
        ]) {
            expect(screen.getByRole('button', { name })).toBeDisabled()
        }
        expect(
            screen.getByRole('combobox', { name: 'Move lesson Install to section' }),
        ).toBeDisabled()
        await userEvent.type(screen.getByLabelText('New section title'), 'Extra')
        expect(screen.getByRole('button', { name: /add section/i })).toBeDisabled()

        coursesApi.getCourse.mockResolvedValue({
            ...course,
            sections: [first, second, extra],
        })
        await click(/reload outline/i)

        expect(await screen.findByRole('heading', { name: 'Extra' })).toBeInTheDocument()
        expect(screen.queryByText(/could not be reloaded/)).not.toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'Move lesson Install down' }),
        ).toBeEnabled()
        expect(screen.getByLabelText('Title')).toHaveValue('Node basics 2')
        expect(useUnsavedStore.getState().dirty).toBe(true)
    })

    it('says the outline may be out of date when a failed save cannot reload it', async () => {
        coursesApi.saveOutline.mockRejectedValue(httpError(409, 'other words'))
        await renderEditor()
        coursesApi.getCourse.mockRejectedValue(httpError(500, 'Database down'))
        await click('Move lesson Install down')

        expect(
            await screen.findByText(
                'The outline could not be reloaded and may be out of date.',
                {},
                { timeout: 3000 },
            ),
        ).toBeInTheDocument()
        expect(
            screen.getByText('The outline changed. Reload and try again.'),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'Move lesson Install down' }),
        ).toBeDisabled()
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

    describe('bulk actions', () => {
        const check = (name: string) =>
            userEvent.click(screen.getByRole('checkbox', { name }))
        const bar = () => screen.queryByRole('region', { name: 'Selected lessons' })

        it('publishes every lesson of a section and clears the selection', async () => {
            coursesApi.bulkLessons.mockResolvedValue(course)
            await renderEditor()
            expect(bar()).not.toBeInTheDocument()
            await check('Select all lessons in Basics')
            expect(screen.getByRole('status')).toHaveTextContent('2 lessons selected')
            await click('Publish selected')

            expect(coursesApi.bulkLessons).toHaveBeenCalledWith(3, 'publish', [11, 12])
            await waitFor(() => expect(bar()).not.toBeInTheDocument())
            expect(await screen.findByText('Lessons published')).toBeInTheDocument()
            expect(screen.getByRole('heading', { name: 'Outline' })).toHaveFocus()
        })

        it('keeps a lesson that was ticked while the others were being saved', async () => {
            const saving = deferred<CourseDetail>()
            coursesApi.bulkLessons.mockReturnValue(saving.promise)
            await renderEditor()
            await check('Select lesson Install')
            await click('Publish selected')
            await check('Select lesson Run')
            await act(async () => saving.resolve(course))
            await waitFor(() =>
                expect(
                    screen.getByRole('checkbox', { name: 'Select lesson Install' }),
                ).not.toBeChecked(),
            )
            expect(
                screen.getByRole('checkbox', { name: 'Select lesson Run' }),
            ).toBeChecked()
        })

        it('does not publish a lesson with unsaved text, but can trash it', async () => {
            writeDraft(draftKeys.lesson(12), { values: {}, slugUnlocked: false })
            coursesApi.bulkLessons.mockResolvedValue(course)
            await renderEditor()
            await check('Select all lessons in Basics')
            await click('Publish selected')
            expect(
                await screen.findByText(/unsaved text first: “Run”/),
            ).toBeInTheDocument()
            await click('Publish lesson Run')
            expect(coursesApi.bulkLessons).not.toHaveBeenCalled()

            await click('Trash selected')
            await click('Move to trash')
            expect(coursesApi.bulkLessons).toHaveBeenCalledWith(3, 'trash', [11, 12])
        })

        it('drops the older copy of a published lesson', async () => {
            const client = new QueryClient()
            client.setQueryData(['lesson', 11], { id: 11 })
            client.setQueryData(['lesson', 12], { id: 12 })
            coursesApi.bulkLessons.mockResolvedValue(course)
            render(
                <QueryClientProvider client={client}>
                    <CourseOutline
                        course={course}
                        outOfDate={false}
                        onReload={() => {}}
                    />
                </QueryClientProvider>,
            )
            await click('Publish lesson Install')
            await waitFor(() =>
                expect(client.getQueryData(['lesson', 11])).toBeUndefined(),
            )
            expect(client.getQueryData(['lesson', 12])).toBeDefined()
        })

        it('keeps the selection and names the problem when it fails', async () => {
            const problem = 'Add some text or a video before publishing: “Run”.'
            coursesApi.bulkLessons.mockRejectedValue(httpError(400, problem))
            await renderEditor()
            await check('Select lesson Run')
            await click('Publish selected')

            expect(await screen.findByText(problem)).toBeInTheDocument()
            expect(screen.getByRole('status')).toHaveTextContent('1 lesson selected')
        })

        it('moves the selected lessons in outline order', async () => {
            coursesApi.saveOutline.mockResolvedValue(course)
            await renderEditor()
            await check('Select lesson Run')
            await check('Select lesson Install')
            fireEvent.mouseDown(
                screen.getByRole('combobox', {
                    name: 'Move selected lessons to section',
                }),
            )
            fireEvent.click(await screen.findByTitle('Advanced'))

            await waitFor(() =>
                expect(coursesApi.saveOutline).toHaveBeenCalledWith(3, [
                    { ...first, lessons: [] },
                    { ...second, lessons: first.lessons },
                ]),
            )
        })

        it('moves the selected lessons to the trash and restores them in order', async () => {
            coursesApi.bulkLessons.mockResolvedValue({ ...course, sections: [second] })
            trashApi.restoreTrash.mockResolvedValue(undefined)
            await renderEditor()
            await check('Select all lessons in Basics')
            await click('Trash selected')
            expect(coursesApi.bulkLessons).not.toHaveBeenCalled()
            await click('Move to trash')
            expect(coursesApi.bulkLessons).toHaveBeenCalledWith(3, 'trash', [11, 12])

            await userEvent.click(await screen.findByRole('button', { name: 'Undo' }))
            expect(await screen.findByText('Restored')).toBeInTheDocument()
            expect(trashApi.restoreTrash.mock.calls).toEqual([
                [
                    [
                        { type: 'lesson', id: 11 },
                        { type: 'lesson', id: 12 },
                    ],
                ],
            ])
        })

        it('forgets selected lessons that are gone', async () => {
            coursesApi.deleteLesson.mockResolvedValue(undefined)
            coursesApi.bulkLessons.mockResolvedValue(course)
            await renderEditor()
            await check('Select all lessons in Basics')
            coursesApi.getCourse.mockResolvedValue({
                ...course,
                sections: [{ ...first, lessons: [first.lessons[1]] }, second],
            })
            await click('Delete lesson Install')
            await click('Move to trash')
            await waitFor(() =>
                expect(screen.getByRole('status')).toHaveTextContent('1 lesson selected'),
            )
            await waitFor(() =>
                expect(
                    screen.getByRole('button', { name: 'Publish selected' }),
                ).toBeEnabled(),
            )
            await click('Publish selected')
            expect(coursesApi.bulkLessons).toHaveBeenCalledWith(3, 'publish', [12])
        })

        it('publishes or unpublishes one lesson from its row', async () => {
            const live = { ...first.lessons[0], status: 'published' as const }
            const changed = {
                ...course,
                sections: [{ ...first, lessons: [live, first.lessons[1]] }, second],
            }
            coursesApi.bulkLessons.mockResolvedValue(changed)
            await renderEditor()
            await click('Publish lesson Install')
            expect(coursesApi.bulkLessons).toHaveBeenCalledWith(3, 'publish', [11])

            // The course itself is still a draft.
            expect(await screen.findByText(/This course is a draft/)).toBeInTheDocument()
            await waitFor(() =>
                expect(
                    screen.getByRole('button', { name: 'Unpublish lesson Install' }),
                ).toBeEnabled(),
            )
            await click('Unpublish lesson Install')
            expect(coursesApi.bulkLessons).toHaveBeenLastCalledWith(3, 'unpublish', [11])
        })
    })
})
