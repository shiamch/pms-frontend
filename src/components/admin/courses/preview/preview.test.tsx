import { render, screen } from '@testing-library/react'
import { AxiosError, AxiosHeaders } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CourseDetail, LessonDetail, OutlineLesson } from '@/types/course'
import { AdminProviders } from '../../AdminProviders'
import { CourseEditor } from '../CourseEditor'
import { useDraftStore } from '../draft-store'
import { EditLesson } from '../LessonEditor'
import { CoursePreview } from './CoursePreview'
import { LessonPreview } from './LessonPreview'

const nav = vi.hoisted(() => ({ search: '', replace: vi.fn() }))
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: nav.replace }),
    usePathname: () => '/admin/courses/3/preview',
    useSearchParams: () => new URLSearchParams(nav.search),
}))
vi.mock('../../blogs/MarkdownField', () => ({ MarkdownField: () => null }))

const coursesApi = vi.hoisted(() => ({
    getCourse: vi.fn(),
    getLesson: vi.fn(),
    createCourse: vi.fn(),
    updateCourse: vi.fn(),
    createLesson: vi.fn(),
    updateLesson: vi.fn(),
}))
vi.mock('@/lib/admin/courses-api', () => coursesApi)

const fetchMock = vi.fn()

const outlineLesson = (
    id: number,
    title: string,
    status: OutlineLesson['status'],
): OutlineLesson => ({
    id,
    title,
    slug: `lesson-${id}`,
    readingMinutes: 1,
    status,
    position: id,
    hasVideo: false,
})

const course: CourseDetail = {
    id: 3,
    title: 'Node basics',
    slug: 'node-basics',
    excerpt: null,
    description: 'About **Node**',
    coverImageUrl: null,
    status: 'published',
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    lessonCount: 3,
    totalMinutes: 3,
    sections: [
        {
            id: 1,
            title: 'Basics',
            position: 1,
            lessons: [
                outlineLesson(11, 'Install', 'published'),
                outlineLesson(12, 'Run', 'draft'),
                outlineLesson(13, 'Deploy', 'published'),
            ],
        },
        {
            id: 2,
            title: 'Later',
            position: 2,
            lessons: [outlineLesson(14, 'Secret', 'draft')],
        },
    ],
}

const lesson: LessonDetail = {
    id: 12,
    courseId: 3,
    sectionId: 1,
    title: 'Run',
    slug: 'lesson-12',
    content: 'Type **node**',
    youtubeVideoId: null,
    readingMinutes: 1,
    status: 'draft',
    position: 2,
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
}

const show = (page: React.ReactNode) => render(<AdminProviders>{page}</AdminProviders>)

const hrefs = (name: RegExp) =>
    screen.getAllByRole('link', { name }).map((link) => link.getAttribute('href'))

const httpError = (status: number) => {
    const config = { headers: new AxiosHeaders() }
    return new AxiosError('fail', 'ERR', config, undefined, {
        status,
        data: {},
        statusText: '',
        headers: {},
        config,
    })
}

beforeEach(() => {
    vi.resetAllMocks()
    vi.stubGlobal('fetch', fetchMock)
    // jsdom has no dialogs.
    HTMLDialogElement.prototype.close = () => {}
    nav.search = ''
    useDraftStore.setState({ drafts: {} })
    coursesApi.getCourse.mockResolvedValue(course)
    coursesApi.getLesson.mockResolvedValue(lesson)
})

afterEach(() => vi.unstubAllGlobals())

describe('CoursePreview', () => {
    it('shows drafts, with links that stay in the preview', async () => {
        show(<CoursePreview courseId={3} />)
        expect(await screen.findByText('Later')).toBeInTheDocument()
        expect(hrefs(/Start reading/)).toEqual(['/admin/courses/3/preview/11'])
        expect(hrefs(/Run/)).toEqual(['/admin/courses/3/preview/12'])
        expect(hrefs(/Back to editing/)).toEqual(['/admin/courses/3/edit'])
    })

    it('hides drafts as a visitor, and keeps that view in its links', async () => {
        nav.search = 'view=visitor'
        show(<CoursePreview courseId={3} />)
        expect(await screen.findByText('Basics')).toBeInTheDocument()
        expect(screen.queryByText('Run')).not.toBeInTheDocument()
        expect(screen.queryByText('Later')).not.toBeInTheDocument()
        expect(hrefs(/Install/)).toEqual(['/admin/courses/3/preview/11?view=visitor'])
    })

    it('says that visitors cannot see a draft course', async () => {
        nav.search = 'view=visitor'
        coursesApi.getCourse.mockResolvedValue({ ...course, status: 'draft' })
        show(<CoursePreview courseId={3} />)
        expect(
            await screen.findByText("Visitors can't see this yet."),
        ).toBeInTheDocument()
        expect(screen.queryByText('Basics')).not.toBeInTheDocument()
    })

    it('goes to the login page without a session', async () => {
        coursesApi.getCourse.mockRejectedValue(httpError(401))
        show(<CoursePreview courseId={3} />)
        await vi.waitFor(() =>
            expect(nav.replace).toHaveBeenCalledWith(
                '/admin/login?returnTo=%2Fadmin%2Fcourses%2F3%2Fpreview',
            ),
        )
    })

    it.each([NaN, 3])('says when there is nothing to preview (%s)', async (id) => {
        coursesApi.getCourse.mockRejectedValue(httpError(404))
        show(<CoursePreview courseId={id} />)
        expect(await screen.findByText('Nothing to preview here')).toBeInTheDocument()
    })
})

describe('LessonPreview', () => {
    it('shows a draft lesson without asking about a student', async () => {
        show(<LessonPreview courseId={3} lessonId={12} />)
        expect(await screen.findByRole('heading', { name: 'Run' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Mark as complete' })).toBeDisabled()
        expect(hrefs(/Previous/)).toEqual(['/admin/courses/3/preview/11'])
        expect(hrefs(/Next/)).toEqual(['/admin/courses/3/preview/13'])
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('says that visitors cannot see a draft lesson', async () => {
        nav.search = 'view=visitor'
        show(<LessonPreview courseId={3} lessonId={12} />)
        expect(
            await screen.findByText("Visitors can't see this yet."),
        ).toBeInTheDocument()
        expect(screen.queryByText('Type')).not.toBeInTheDocument()
    })

    it('skips drafts in the previous and next links as a visitor', async () => {
        nav.search = 'view=visitor'
        coursesApi.getLesson.mockResolvedValue({
            ...lesson,
            id: 11,
            title: 'Install',
            slug: 'lesson-11',
            status: 'published',
        })
        show(<LessonPreview courseId={3} lessonId={11} />)
        await screen.findByRole('heading', { name: 'Install' })
        expect(hrefs(/Next/)).toEqual(['/admin/courses/3/preview/13?view=visitor'])
    })

    it('does not show a lesson of another course', async () => {
        coursesApi.getLesson.mockResolvedValue({ ...lesson, courseId: 9 })
        show(<LessonPreview courseId={3} lessonId={12} />)
        expect(await screen.findByText('Nothing to preview here')).toBeInTheDocument()
    })
})

describe('links in the editors', () => {
    const live = () => screen.queryByRole('link', { name: /View live/ })

    it('lead from a course to its preview and public page', async () => {
        show(<CourseEditor id={3} />)
        const preview = await screen.findByRole('link', { name: /Preview/ })
        expect(preview).toHaveAttribute('href', '/admin/courses/3/preview')
        expect(preview).toHaveAttribute('target', '_blank')
        expect(live()).toHaveAttribute(
            'href',
            'http://localhost:5173/courses/node-basics',
        )
    })

    it('leave out the public page of a draft course', async () => {
        coursesApi.getCourse.mockResolvedValue({ ...course, status: 'draft' })
        show(<CourseEditor id={3} />)
        await screen.findByRole('link', { name: /Preview/ })
        expect(live()).not.toBeInTheDocument()
    })

    it('show the public page of a lesson only if its course is public too', async () => {
        coursesApi.getLesson.mockResolvedValue({ ...lesson, status: 'published' })
        const { unmount } = show(<EditLesson courseId={3} lessonId={12} />)
        expect(await screen.findByRole('link', { name: /View live/ })).toHaveAttribute(
            'href',
            'http://localhost:5173/courses/node-basics/lesson-12',
        )
        unmount()

        coursesApi.getCourse.mockResolvedValue({ ...course, status: 'draft' })
        show(<EditLesson courseId={3} lessonId={12} />)
        await screen.findByRole('link', { name: /Preview/ })
        await vi.waitFor(() => expect(coursesApi.getCourse).toHaveBeenCalledTimes(2))
        expect(live()).not.toBeInTheDocument()
    })

    it('say that a preview leaves out unsaved text', async () => {
        show(<CourseEditor id={3} />)
        const title = await screen.findByLabelText('Title')
        expect(screen.queryByText(/last saved version/)).not.toBeInTheDocument()
        const { default: userEvent } = await import('@testing-library/user-event')
        await userEvent.type(title, '!')
        expect(
            await screen.findByText('Preview shows the last saved version.'),
        ).toBeInTheDocument()
    })
})
