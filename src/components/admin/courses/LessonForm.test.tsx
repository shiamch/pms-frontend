import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { Activity } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUnsavedStore } from '@/lib/admin/unsaved-store'
import type { CourseDetail, LessonDetail } from '@/types/course'
import { AdminProviders } from '../AdminProviders'
import { useDraftStore } from './draft-store'
import { EditLesson, NewLesson } from './LessonEditor'
import { LessonForm } from './LessonForm'

const nav = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock('next/navigation', () => ({
    useRouter: () => ({
        push: vi.fn(),
        replace: nav.replace,
    }),
    usePathname: () => '/admin/courses/3/lessons/new',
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
            aria-label="Content"
            value={value ?? ''}
            onChange={(e) => onChange?.(e.target.value)}
        />
    ),
}))

const coursesApi = vi.hoisted(() => ({
    getCourse: vi.fn(),
    getLesson: vi.fn(),
    createLesson: vi.fn(),
    updateLesson: vi.fn(),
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
    lessonCount: 1,
    totalMinutes: 1,
    sections: [
        { id: 1, title: 'Basics', position: 1, lessons: [] },
        { id: 2, title: 'Advanced', position: 2, lessons: [] },
    ],
}

const lesson: LessonDetail = {
    id: 11,
    courseId: 3,
    sectionId: 1,
    title: 'Install',
    slug: 'install',
    content: 'Run it.',
    youtubeVideoId: null,
    readingMinutes: 1,
    status: 'draft',
    position: 1,
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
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
const serverError = (status: number, msg: string) =>
    httpError(status, { msg, location: 'server' })

const deferred = <T,>() => {
    let resolve: (value: T) => void = () => {}
    const promise = new Promise<T>((done) => {
        resolve = done
    })
    return { promise, resolve }
}

const wrap = (node: React.ReactNode) => <AdminProviders>{node}</AdminProviders>

const title = () => screen.getByLabelText('Title')
const content = () => screen.getByLabelText('Content')
const slug = () => screen.getByLabelText('Slug')
const video = () => screen.getByLabelText('YouTube URL')
const type = (element: HTMLElement, value: string) =>
    fireEvent.change(element, { target: { value } })
const save = () => userEvent.click(screen.getAllByRole('button', { name: /save/i })[0])
const dirty = () => useUnsavedStore.getState().dirty
const saveLesson = coursesApi.updateLesson

/** A page as Next keeps it: hidden while another page is open. */
const page = (node: React.ReactNode, shown = true) =>
    wrap(<Activity mode={shown ? 'visible' : 'hidden'}>{node}</Activity>)

const versions = {
    first: '2026-11-01T00:00:00Z',
    second: '2026-11-02T00:00:00Z',
    third: '2026-11-03T00:00:00Z',
}

beforeEach(() => {
    vi.resetAllMocks()
    useDraftStore.setState({ drafts: {} })
    coursesApi.getCourse.mockResolvedValue(course)
    coursesApi.getLesson.mockResolvedValue(lesson)
})

describe('LessonForm', () => {
    it('creates the lesson in its section and opens its editor', async () => {
        coursesApi.createLesson.mockResolvedValue({ ...lesson, id: 21 })
        render(wrap(<NewLesson courseId={3} sectionId={2} />))
        type(await screen.findByLabelText('Title'), 'নোড শিখি')
        type(content(), '```js\n1\n```')
        type(video(), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        await save()

        await waitFor(() =>
            expect(nav.replace).toHaveBeenCalledWith('/admin/courses/3/lessons/21/edit'),
        )
        expect(coursesApi.createLesson).toHaveBeenCalledWith(2, {
            title: 'নোড শিখি',
            content: '```js\n1\n```',
            youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            status: 'draft',
        })
        // The course outline is fetched again.
        expect(coursesApi.getCourse).toHaveBeenCalledTimes(2)
        expect(title()).toHaveValue('')
        expect(dirty()).toBe(false)
    })

    it('allows no typing while the lesson is being created', async () => {
        const request = deferred<LessonDetail>()
        coursesApi.createLesson.mockReturnValue(request.promise)
        render(wrap(<LessonForm courseId={3} sectionId={1} />))
        type(title(), 'Install')
        await save()

        await waitFor(() => expect(title()).toBeDisabled())
        expect(content()).toBeDisabled()
        request.resolve(lesson)
        await waitFor(() => expect(title()).toBeEnabled())
    })

    it('sends only changed fields and shows what the server saved', async () => {
        coursesApi.updateLesson.mockResolvedValue({
            ...lesson,
            slug: 'setup-2',
            youtubeVideoId: 'dQw4w9WgXcQ',
        })
        render(wrap(<LessonForm courseId={3} sectionId={1} lesson={lesson} />))
        type(slug(), 'setup')
        type(video(), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        await save()

        await waitFor(() => expect(video()).toHaveValue('https://youtu.be/dQw4w9WgXcQ'))
        expect(coursesApi.updateLesson).toHaveBeenCalledWith(11, {
            slug: 'setup',
            youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            expectedUpdatedAt: lesson.updatedAt,
        })
        expect(slug()).toHaveValue('setup-2')
        expect(
            screen.getByText('Saved with slug “setup-2” because “setup” was taken.'),
        ).toBeInTheDocument()
        expect(dirty()).toBe(false)
    })

    it('keeps text typed while the save is running as unsaved', async () => {
        const request = deferred<LessonDetail>()
        coursesApi.updateLesson.mockReturnValue(request.promise)
        render(wrap(<LessonForm courseId={3} sectionId={1} lesson={lesson} />))
        type(video(), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        await save()
        await waitFor(() => expect(coursesApi.updateLesson).toHaveBeenCalled())
        type(content(), 'Run it twice.')
        type(video(), 'https://youtu.be/aaaaaaaaaaa')
        request.resolve({ ...lesson, youtubeVideoId: 'dQw4w9WgXcQ' })

        expect(await screen.findByText('Lesson saved')).toBeInTheDocument()
        expect(content()).toHaveValue('Run it twice.')
        expect(video()).toHaveValue('https://youtu.be/aaaaaaaaaaa')
        expect(dirty()).toBe(true)
    })

    it('shows a backend error on the YouTube field', async () => {
        coursesApi.updateLesson.mockRejectedValue(
            httpError(400, {
                type: 'field',
                path: 'youtubeUrl',
                msg: 'Enter a YouTube video URL',
                location: 'body',
            }),
        )
        render(wrap(<LessonForm courseId={3} sectionId={1} lesson={lesson} />))
        type(video(), 'https://vimeo.com/1')
        await save()

        expect(await screen.findByText('Enter a YouTube video URL')).toBeInTheDocument()
        expect(video()).toHaveAttribute('aria-invalid', 'true')
        expect(video()).toHaveValue('https://vimeo.com/1')
        expect(dirty()).toBe(true)
    })

    it('marks unsaved edits and warns before going back to the course', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
        render(wrap(<EditLesson courseId={3} lessonId={11} />))
        const back = await screen.findByRole('link', { name: /back to course/i })
        expect(back).toHaveAttribute('href', '/admin/courses/3/edit')
        expect(dirty()).toBe(false)

        type(content(), 'Changed')
        expect(dirty()).toBe(true)
        expect(fireEvent.click(back)).toBe(false)
        expect(confirm).toHaveBeenCalled()
        confirm.mockRestore()
    })

    it('allows no slug typing while a save is running', async () => {
        const request = deferred<LessonDetail>()
        saveLesson.mockReturnValue(request.promise)
        render(wrap(<LessonForm courseId={3} sectionId={1} lesson={lesson} />))
        fireEvent.click(screen.getByLabelText('Published'))
        await save()

        await waitFor(() => expect(slug()).toBeDisabled())
        expect(title()).toBeEnabled()
        request.resolve({ ...lesson, status: 'published' })
        await screen.findByRole('button', { name: /edit slug/i })
    })

    it('locks the slug of a published lesson', () => {
        render(
            wrap(
                <LessonForm
                    courseId={3}
                    sectionId={1}
                    lesson={{ ...lesson, status: 'published' }}
                />,
            ),
        )
        expect(slug()).toBeDisabled()
        expect(screen.getByRole('button', { name: /edit slug/i })).toBeInTheDocument()
    })
})

// Next keeps left pages' state, and may reuse a page for another URL.
describe('a kept lesson page', () => {
    const newLesson = (section = 1) => <NewLesson courseId={3} sectionId={section} />
    const editLesson = <EditLesson courseId={3} lessonId={11} />

    it('keeps text left without a warning on the next visit', async () => {
        const { rerender } = render(page(newLesson()))
        type(await screen.findByLabelText('Title'), 'Left behind')
        rerender(page(newLesson(), false))
        expect(dirty()).toBe(false)

        rerender(page(newLesson()))
        expect(title()).toHaveValue('Left behind')
        expect(dirty()).toBe(true)
    })

    it.each([
        ['new lesson', newLesson()],
        ['lesson', editLesson],
    ])('keeps text of a %s after Next dropped the page', async (_, node) => {
        const { unmount } = render(wrap(node))
        type(await screen.findByLabelText('Content'), 'Left behind')
        unmount()

        render(wrap(node))
        expect(await screen.findByLabelText('Content')).toHaveValue('Left behind')
        expect(dirty()).toBe(true)
    })

    it('keeps the texts of two sections apart', async () => {
        const { rerender } = render(wrap(newLesson(1)))
        type(await screen.findByLabelText('Title'), 'For basics')

        rerender(wrap(newLesson(2)))
        expect(title()).toHaveValue('')
        expect(dirty()).toBe(false)
        type(title(), 'For advanced')

        rerender(wrap(newLesson(1)))
        expect(title()).toHaveValue('For basics')
        expect(dirty()).toBe(true)
    })

    it.each([
        ['new lesson', newLesson(), ''],
        ['lesson', editLesson, 'Run it.'],
    ])('forgets the text of a %s after a confirmed leave', async (_, node, before) => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
        const { rerender } = render(page(node))
        type(await screen.findByLabelText('Content'), 'Not wanted')
        fireEvent.click(screen.getByRole('link', { name: /back to course/i }))
        rerender(page(node, false))

        rerender(page(node))
        expect(content()).toHaveValue(before)
        expect(dirty()).toBe(false)
        confirm.mockRestore()
    })

    it('keeps the text when the link opens in a new tab', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
        render(page(newLesson()))
        type(await screen.findByLabelText('Title'), 'Still here')
        fireEvent.click(screen.getByRole('link', { name: /back to course/i }), {
            metaKey: true,
        })

        expect(confirm).not.toHaveBeenCalled()
        expect(title()).toHaveValue('Still here')
        confirm.mockRestore()
    })

    it('is empty after the lesson was created', async () => {
        coursesApi.createLesson.mockResolvedValue({ ...lesson, id: 21 })
        const { unmount } = render(wrap(newLesson()))
        type(await screen.findByLabelText('Title'), 'Install')
        await save()
        await waitFor(() => expect(nav.replace).toHaveBeenCalled())
        unmount()

        render(wrap(newLesson()))
        expect(await screen.findByLabelText('Title')).toHaveValue('')
    })

    it('shows the saved text after a confirmed leave during the save', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
        const request = deferred<LessonDetail>()
        saveLesson.mockReturnValue(request.promise)
        render(page(editLesson))
        type(await screen.findByLabelText('Content'), 'Saved text')
        await save()
        await waitFor(() => expect(saveLesson).toHaveBeenCalled())
        fireEvent.click(screen.getByRole('link', { name: /back to course/i }))
        request.resolve({
            ...lesson,
            content: 'Saved text',
            updatedAt: versions.second,
        })

        await waitFor(() => expect(content()).toHaveValue('Saved text'))
        expect(dirty()).toBe(false)
        confirm.mockRestore()
    })

    it('keeps text typed in a reopened page while its first save runs', async () => {
        const request = deferred<LessonDetail>()
        saveLesson.mockReturnValue(request.promise)
        const { unmount } = render(wrap(editLesson))
        type(await screen.findByLabelText('Content'), 'First')
        await save()
        await waitFor(() => expect(saveLesson).toHaveBeenCalled())
        unmount()

        render(wrap(editLesson))
        type(await screen.findByLabelText('Content'), 'First and second')
        request.resolve({ ...lesson, content: 'First', updatedAt: versions.second })
        await new Promise((done) => setTimeout(done, 50))

        expect(content()).toHaveValue('First and second')
        expect(dirty()).toBe(true)
    })

    it('keeps unsaved text when the lesson is gone', async () => {
        const { rerender } = render(page(editLesson))
        type(await screen.findByLabelText('Content'), 'Only copy')
        rerender(page(editLesson, false))
        coursesApi.getLesson.mockRejectedValue(serverError(404, 'Lesson not found'))
        rerender(page(editLesson))

        await waitFor(() => expect(coursesApi.getLesson).toHaveBeenCalledTimes(2))
        await new Promise((done) => setTimeout(done, 50))
        expect(content()).toHaveValue('Only copy')
    })

    it('shows the lesson in the URL', async () => {
        coursesApi.getLesson.mockImplementation((id: number) =>
            Promise.resolve({ ...lesson, id, title: `Lesson ${id}` }),
        )
        const { rerender } = render(wrap(<EditLesson courseId={3} lessonId={11} />))
        expect(await screen.findByDisplayValue('Lesson 11')).toBeInTheDocument()

        rerender(wrap(<EditLesson courseId={3} lessonId={12} />))
        expect(await screen.findByDisplayValue('Lesson 12')).toBeInTheDocument()
    })
})

describe('a lesson changed elsewhere', () => {
    const changed = 'This changed elsewhere since you opened it.'
    const newer = { ...lesson, content: 'Newer', updatedAt: versions.second }
    const editor = <EditLesson courseId={3} lessonId={11} />

    it('sends the version it started from, then the one it saved', async () => {
        saveLesson.mockResolvedValueOnce({ ...newer, content: 'One' })
        saveLesson.mockResolvedValueOnce({ ...newer, updatedAt: versions.third })
        render(wrap(<LessonForm courseId={3} sectionId={1} lesson={lesson} />))
        type(content(), 'One')
        await save()
        await waitFor(() => expect(dirty()).toBe(false))
        type(content(), 'Two')
        await save()

        await waitFor(() => expect(saveLesson).toHaveBeenCalledTimes(2))
        expect(saveLesson.mock.calls.map(([, body]) => body)).toEqual([
            { content: 'One', expectedUpdatedAt: versions.first },
            { content: 'Two', expectedUpdatedAt: versions.second },
        ])
    })

    it('keeps the typed text on 409 until the latest version is loaded', async () => {
        saveLesson.mockRejectedValueOnce(serverError(409, changed))
        render(wrap(editor))
        type(await screen.findByLabelText('Content'), 'Mine')
        await save()

        expect(await screen.findByText(changed)).toBeInTheDocument()
        expect(content()).toHaveValue('Mine')
        expect(dirty()).toBe(true)
        expect(screen.queryByText('Lesson saved')).not.toBeInTheDocument()

        coursesApi.getLesson.mockResolvedValue(newer)
        const load = () =>
            userEvent.click(screen.getByRole('button', { name: 'Load latest version' }))
        await load()
        await userEvent.click(await screen.findByRole('button', { name: 'Keep my text' }))
        expect(content()).toHaveValue('Mine')

        await load()
        // The first dialog is still closing.
        const discard = await screen.findAllByRole('button', { name: 'Discard my text' })
        await userEvent.click(discard[discard.length - 1])
        await waitFor(() => expect(content()).toHaveValue('Newer'))
        expect(dirty()).toBe(false)
        expect(screen.queryByText(changed)).not.toBeInTheDocument()

        saveLesson.mockResolvedValueOnce({ ...newer, updatedAt: versions.third })
        type(content(), 'Mine again')
        await save()
        await waitFor(() =>
            expect(saveLesson).toHaveBeenLastCalledWith(11, {
                content: 'Mine again',
                expectedUpdatedAt: versions.second,
            }),
        )
    })

    it('takes in newer data on the next visit when nothing is unsaved', async () => {
        const { rerender } = render(page(editor))
        await screen.findByDisplayValue('Run it.')
        rerender(page(editor, false))
        coursesApi.getLesson.mockResolvedValue(newer)
        rerender(page(editor))

        await waitFor(() => expect(content()).toHaveValue('Newer'))
        expect(dirty()).toBe(false)
        saveLesson.mockResolvedValue({ ...newer, updatedAt: versions.third })
        type(content(), 'Newest')
        await save()
        await waitFor(() =>
            expect(saveLesson).toHaveBeenCalledWith(11, {
                content: 'Newest',
                expectedUpdatedAt: versions.second,
            }),
        )
    })

    it('never replaces unsaved text or its version with a refetch', async () => {
        saveLesson.mockRejectedValue(serverError(409, changed))
        const { rerender } = render(page(editor))
        type(await screen.findByLabelText('Content'), 'Mine')
        rerender(page(editor, false))
        coursesApi.getLesson.mockResolvedValue(newer)
        rerender(page(editor))
        await waitFor(() => expect(coursesApi.getLesson).toHaveBeenCalledTimes(2))
        await new Promise((done) => setTimeout(done, 50))

        expect(content()).toHaveValue('Mine')
        await save()
        await waitFor(() =>
            expect(saveLesson).toHaveBeenCalledWith(11, {
                content: 'Mine',
                expectedUpdatedAt: versions.first,
            }),
        )
    })
})

describe('publishing a blank lesson', () => {
    const blank = 'Add some text or a video before publishing.'
    const publish = () => fireEvent.click(screen.getByLabelText('Published'))
    const renderForm = (saved?: LessonDetail) =>
        render(wrap(<LessonForm courseId={3} sectionId={1} lesson={saved} />))

    it('is refused on the content field, but a draft is not', async () => {
        coursesApi.createLesson.mockResolvedValue(lesson)
        renderForm()
        type(title(), 'Install')
        type(content(), '  ')
        publish()
        await save()

        expect(await screen.findByText(blank)).toBeInTheDocument()
        expect(coursesApi.createLesson).not.toHaveBeenCalled()

        fireEvent.click(screen.getByLabelText('Draft'))
        await waitFor(() => expect(screen.queryByText(blank)).not.toBeInTheDocument())
        await save()
        await waitFor(() => expect(coursesApi.createLesson).toHaveBeenCalled())
    })

    it('is allowed with a video', async () => {
        saveLesson.mockResolvedValue(lesson)
        renderForm({
            ...lesson,
            content: '',
            status: 'published',
            youtubeVideoId: 'dQw4w9WgXcQ',
        })
        type(title(), 'Watch')
        await save()
        await waitFor(() => expect(saveLesson).toHaveBeenCalledTimes(1))
    })

    it('is refused when the only video is removed', async () => {
        renderForm({
            ...lesson,
            content: '',
            status: 'published',
            youtubeVideoId: 'dQw4w9WgXcQ',
        })
        type(video(), '')
        await save()
        expect(await screen.findByText(blank)).toBeInTheDocument()
        expect(saveLesson).not.toHaveBeenCalled()
    })
})

describe('lesson pages that cannot be shown', () => {
    it.each([Number.NaN, 0, 99])('says the section %s is not found', async (id) => {
        render(wrap(<NewLesson courseId={3} sectionId={id} />))
        expect(await screen.findByText('Section not found')).toBeInTheDocument()
        expect(screen.queryByLabelText('Title')).not.toBeInTheDocument()
    })

    it('says so when the lesson belongs to another course', async () => {
        render(wrap(<EditLesson courseId={4} lessonId={11} />))
        expect(await screen.findByText('Lesson not found')).toBeInTheDocument()
    })

    it('says so when the lesson does not exist', async () => {
        coursesApi.getLesson.mockRejectedValue(serverError(404, 'Lesson not found'))
        render(wrap(<EditLesson courseId={3} lessonId={11} />))
        expect(await screen.findByText('Lesson not found')).toBeInTheDocument()
    })

    it('offers a retry when the lesson request fails', async () => {
        coursesApi.getLesson.mockRejectedValue(serverError(500, 'Server broke'))
        render(wrap(<EditLesson courseId={3} lessonId={11} />))
        const retry = await screen.findByRole(
            'button',
            { name: 'Retry' },
            { timeout: 3000 },
        )
        coursesApi.getLesson.mockResolvedValue(lesson)
        await userEvent.click(retry)
        expect(await screen.findByDisplayValue('Install')).toBeInTheDocument()
    })

    it('offers a retry when the course request fails', async () => {
        coursesApi.getCourse.mockRejectedValue(serverError(500, 'Server broke'))
        render(wrap(<NewLesson courseId={3} sectionId={1} />))
        expect(
            await screen.findByRole('button', { name: 'Retry' }, { timeout: 3000 }),
        ).toBeInTheDocument()
        expect(screen.queryByText('Section not found')).not.toBeInTheDocument()
    })
})
