import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    completed,
    self,
    status,
    stubStudentBackend,
    testStudent,
} from '@/test/student-backend'
import type { CourseDetail } from '@/types/course'

const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({
    usePathname: () => '/lesson',
    useRouter: () => ({ push }),
}))

const slug = 'কোর্স'
const progressPath = `GET /courses/${encodeURIComponent(slug)}/progress`
const lesson = { readingMinutes: 3, status: 'published', hasVideo: false } as const
const course = {
    slug,
    sections: [
        {
            id: 1,
            title: 'Basics',
            position: 1,
            lessons: [
                { ...lesson, id: 1, title: 'First', slug: 'পাঠ', position: 1 },
                { ...lesson, id: 2, title: 'Second', slug: 'second', position: 2 },
            ],
        },
    ],
} as unknown as CourseDetail

const loginForThisLesson = `/login?${new URLSearchParams({
    returnTo: `/courses/${encodeURIComponent(slug)}/${encodeURIComponent('পাঠ')}`,
})}`

const NEXT = { title: 'Second', href: '/next' }
const FINISH = /শেষ করে পরেরটায় যান/

const renderLesson = async (next: typeof NEXT | null = NEXT) => {
    vi.resetModules()
    const { StudentProvider } = await import('@/lib/student/StudentProvider')
    const { LessonActions } = await import('./LessonActions')
    const { CourseProgress } = await import('./CourseProgress')
    const { CourseOutlineNav } = await import('./CourseOutlineNav')
    const { publicLinks } = await import('@/lib/course-nav')
    return render(
        <StudentProvider>
            <CourseProgress courseSlug={slug} lessonIds={[1, 2]} />
            <CourseOutlineNav
                course={course}
                links={publicLinks(course.slug)}
                showProgress
            />
            <LessonActions
                courseSlug={slug}
                lessonSlug="পাঠ"
                lessonId={1}
                nav={{ previous: null, next, courseHref: '/course' }}
            />
        </StudentProvider>,
    )
}

const enabledButton = async (name: RegExp) => {
    const button = await screen.findByRole('button', { name })
    await vi.waitFor(() => expect(button).toBeEnabled())
    return button
}

const press = async (name: RegExp) => userEvent.click(await enabledButton(name))

describe('LessonActions', () => {
    afterEach(() => {
        push.mockReset()
        vi.unstubAllGlobals()
    })

    it('waits for the progress before it offers to complete', async () => {
        let answer: (response: Response) => void = () => {}
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: () => new Promise<Response>((resolve) => (answer = resolve)),
        })
        await renderLesson()

        expect(await screen.findByRole('button', { name: FINISH })).toBeDisabled()
        await act(async () => answer(Response.json({ completedLessonIds: [1] })))
        expect(screen.getByText('শেষ করেছেন')).toBeInTheDocument()
    })

    it('completes at once everywhere, and goes on when it is saved', async () => {
        let saved = () => {}
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(),
            'PUT /lessons/1/completion': () =>
                new Promise<Response>((resolve) => {
                    saved = () => resolve(new Response(null, { status: 204 }))
                }),
        })
        await renderLesson()
        await press(FINISH)

        expect(screen.getByRole('button', { name: FINISH })).toBeDisabled()
        expect(push).not.toHaveBeenCalled()
        expect(
            screen.getByRole('link', { name: /First.*শেষ করেছেন/ }),
        ).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Second/ })).not.toHaveAccessibleName(
            /শেষ করেছেন/,
        )
        expect(screen.getByText('২টির মধ্যে ১টি শেষ')).toBeInTheDocument()
        expect(screen.getByRole('progressbar')).toHaveAttribute('value', '50')

        await act(async () => saved())
        expect(push).toHaveBeenCalledExactlyOnceWith('/next')
        expect(screen.getByRole('link', { name: 'পরের lesson' })).toBeInTheDocument()
    })

    it('unmarks when pressed again', async () => {
        const fetchMock = stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(1),
            'DELETE /lessons/1/completion': status(204),
        })
        await renderLesson()
        await press(/বাতিল করুন/)

        await enabledButton(FINISH)
        expect(screen.getByText('২টির মধ্যে ০টি শেষ')).toBeInTheDocument()
        expect(fetchMock).toHaveBeenLastCalledWith(
            expect.stringContaining('/lessons/1/completion'),
            expect.objectContaining({ method: 'DELETE' }),
        )
    })

    it('switches back and says so when saving fails', async () => {
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(2),
            'PUT /lessons/1/completion': status(500),
        })
        await renderLesson()
        await press(FINISH)

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'জমা হয়নি। আবার চেষ্টা করুন।',
        )
        expect(screen.getByRole('button', { name: FINISH })).toBeEnabled()
        expect(screen.getByText('২টির মধ্যে ১টি শেষ')).toBeInTheDocument()
        expect(push).not.toHaveBeenCalled()
    })

    it('goes to login and hides all progress when the session has ended', async () => {
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(2),
            'PUT /lessons/1/completion': status(401),
        })
        await renderLesson()
        await press(FINISH)

        await vi.waitFor(() =>
            expect(push).toHaveBeenCalledExactlyOnceWith(loginForThisLesson),
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Second/ })).not.toHaveAccessibleName(
            /শেষ করেছেন/,
        )
    })

    it('shows no made-up progress when it cannot be loaded', async () => {
        stubStudentBackend({ 'GET /self': self(testStudent) })
        await renderLesson()

        await enabledButton(FINISH)
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    })

    it('lets a visitor go on, and offers to sign in for this lesson', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderLesson()

        expect(await screen.findByRole('link', { name: 'sign in করুন' })).toHaveAttribute(
            'href',
            loginForThisLesson,
        )
        expect(screen.getByRole('link', { name: 'পরের lesson' })).toHaveAttribute(
            'href',
            '/next',
        )
        expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('lets a reader go on when the backend is down', async () => {
        stubStudentBackend({})
        await renderLesson()
        expect(await screen.findByText('sign in করুন')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'পরের lesson' })).toBeInTheDocument()
    })

    it('stays when the page was left before the save ended', async () => {
        let saved = () => {}
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(),
            'PUT /lessons/1/completion': () =>
                new Promise<Response>((resolve) => {
                    saved = () => resolve(new Response(null, { status: 204 }))
                }),
        })
        const { unmount } = await renderLesson()
        await press(FINISH)
        unmount()
        await act(async () => saved())
        expect(push).not.toHaveBeenCalled()
    })

    it('lets a click on another link win over the next lesson', async () => {
        let saved = () => {}
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(),
            'PUT /lessons/1/completion': () =>
                new Promise<Response>((resolve) => {
                    saved = () => resolve(new Response(null, { status: 204 }))
                }),
        })
        await renderLesson()
        await press(FINISH)
        const other = document.body.appendChild(document.createElement('a'))
        other.href = '#lesson-5'
        fireEvent.click(other)
        await act(async () => saved())
        other.remove()

        expect(push).not.toHaveBeenCalled()
        expect(screen.getByText('শেষ করেছেন')).toBeInTheDocument()
    })

    it('stays on the last lesson and leads back to the course', async () => {
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(),
            'PUT /lessons/1/completion': status(204),
        })
        await renderLesson(null)
        await press(/^শেষ করুন$/)

        expect(
            await screen.findByRole('link', { name: 'Course-এ ফিরে যান' }),
        ).toHaveAttribute('href', '/course')
        expect(push).not.toHaveBeenCalled()
    })
})
