import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUnsavedStore } from '@/lib/admin/unsaved-store'
import type { CourseDetail, LessonDetail } from '@/types/course'
import { AdminProviders } from '../AdminProviders'
import { EditLesson, NewLesson } from './LessonEditor'
import { LessonForm } from './LessonForm'

const nav = vi.hoisted(() => ({ replace: vi.fn(), bfcacheId: 'first' }))
vi.mock('next/navigation', () => ({
    useRouter: () => ({
        push: vi.fn(),
        replace: nav.replace,
        bfcacheId: nav.bfcacheId,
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

beforeEach(() => {
    vi.resetAllMocks()
    nav.bfcacheId = 'first'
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
    it('opens empty on each new visit and for another section', async () => {
        const { rerender } = render(wrap(<NewLesson courseId={3} sectionId={1} />))
        type(await screen.findByLabelText('Title'), 'Left behind')

        nav.bfcacheId = 'second'
        rerender(wrap(<NewLesson courseId={3} sectionId={1} />))
        expect(title()).toHaveValue('')

        type(title(), 'Left again')
        rerender(wrap(<NewLesson courseId={3} sectionId={2} />))
        expect(title()).toHaveValue('')
        expect(dirty()).toBe(false)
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
