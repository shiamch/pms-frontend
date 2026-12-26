import { act, render, screen } from '@testing-library/react'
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

const renderLesson = async () => {
    vi.resetModules()
    const { StudentProvider } = await import('@/lib/student/StudentProvider')
    const { CompleteButton } = await import('./CompleteButton')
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
            <CompleteButton courseSlug={slug} lessonSlug="পাঠ" lessonId={1} />
        </StudentProvider>,
    )
}

const enabledButton = async (name: RegExp) => {
    const button = await screen.findByRole('button', { name })
    await vi.waitFor(() => expect(button).toBeEnabled())
    return button
}

const press = async (name: RegExp) => userEvent.click(await enabledButton(name))

describe('CompleteButton', () => {
    afterEach(() => {
        push.mockReset()
        vi.unstubAllGlobals()
    })

    it('goes to login and back to this lesson when signed out', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderLesson()

        await press(/Mark as complete/)
        expect(push).toHaveBeenCalledExactlyOnceWith(loginForThisLesson)
    })

    it('waits for the signed-in state instead of going to login', async () => {
        let answer: (response: Response) => void = () => {}
        stubStudentBackend({
            'GET /self': () => new Promise<Response>((resolve) => (answer = resolve)),
            [progressPath]: completed(),
            'PUT /lessons/1/completion': status(204),
        })
        await renderLesson()

        const button = screen.getByRole('button', { name: /Mark as complete/ })
        expect(button).toBeDisabled()
        await act(async () => answer(Response.json({ student: testStudent })))
        await press(/Mark as complete/)

        await enabledButton(/Completed/)
        expect(push).not.toHaveBeenCalled()
    })

    it('completes at once, everywhere, and is disabled while saving', async () => {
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
        await press(/Mark as complete/)

        expect(screen.getByRole('button', { name: /Completed/ })).toBeDisabled()
        expect(screen.getByRole('link', { name: /First.*Completed/ })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Second/ })).not.toHaveAccessibleName(
            /Completed/,
        )
        expect(screen.getByText('1 of 2 lessons completed')).toBeInTheDocument()
        expect(screen.getByRole('progressbar')).toHaveAttribute('value', '50')

        await act(async () => saved())
        expect(screen.getByRole('button', { name: /Completed/ })).toBeEnabled()
    })

    it('unmarks when pressed again', async () => {
        const fetchMock = stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(1),
            'DELETE /lessons/1/completion': status(204),
        })
        await renderLesson()
        await press(/Completed/)

        await enabledButton(/Mark as complete/)
        expect(screen.getByText('0 of 2 lessons completed')).toBeInTheDocument()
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
        await press(/Mark as complete/)

        expect(await screen.findByRole('alert')).toHaveTextContent(
            "Couldn't save. Please try again.",
        )
        expect(screen.getByRole('button', { name: /Mark as complete/ })).toBeEnabled()
        expect(screen.getByText('1 of 2 lessons completed')).toBeInTheDocument()
        expect(push).not.toHaveBeenCalled()
    })

    it('goes to login and hides all progress when the session has ended', async () => {
        stubStudentBackend({
            'GET /self': self(testStudent),
            [progressPath]: completed(2),
            'PUT /lessons/1/completion': status(401),
        })
        await renderLesson()
        await press(/Mark as complete/)

        await vi.waitFor(() =>
            expect(push).toHaveBeenCalledExactlyOnceWith(loginForThisLesson),
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Second/ })).not.toHaveAccessibleName(
            /Completed/,
        )
    })

    it('shows no made-up progress when it cannot be loaded', async () => {
        stubStudentBackend({ 'GET /self': self(testStudent) })
        await renderLesson()

        await enabledButton(/Mark as complete/)
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    })

    describe('after a failed student lookup', () => {
        const renderAfterFailure = async () => {
            stubStudentBackend({})
            await renderLesson()
            await enabledButton(/Mark as complete/)
        }

        it('asks again and completes without going to login', async () => {
            await renderAfterFailure()
            let answer: (response: Response) => void = () => {}
            stubStudentBackend({
                'GET /self': () => new Promise<Response>((resolve) => (answer = resolve)),
                [progressPath]: completed(2),
                'PUT /lessons/1/completion': status(204),
            })
            await press(/Mark as complete/)
            expect(screen.getByRole('button', { name: /Mark as/ })).toBeDisabled()
            await act(async () => answer(Response.json({ student: testStudent })))

            await enabledButton(/Completed/)
            expect(screen.getByText('2 of 2 lessons completed')).toBeInTheDocument()
            expect(push).not.toHaveBeenCalled()
        })

        it('keeps the mark when the progress answer is slower than the press', async () => {
            await renderAfterFailure()
            let answer: (response: Response) => void = () => {}
            stubStudentBackend({
                'GET /self': self(testStudent),
                [progressPath]: () =>
                    new Promise<Response>((resolve) => (answer = resolve)),
                'PUT /lessons/1/completion': status(204),
            })
            await press(/Mark as complete/)
            await act(async () => answer(Response.json({ completedLessonIds: [2] })))

            await enabledButton(/Completed/)
            expect(screen.getByText('2 of 2 lessons completed')).toBeInTheDocument()
        })

        it('goes to login when nobody turns out to be signed in', async () => {
            await renderAfterFailure()
            stubStudentBackend({ 'GET /self': self(null) })
            await press(/Mark as complete/)

            await vi.waitFor(() =>
                expect(push).toHaveBeenCalledExactlyOnceWith(loginForThisLesson),
            )
            expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('stays and says so when the lookup fails again', async () => {
            await renderAfterFailure()
            await press(/Mark as complete/)

            expect(await screen.findByRole('alert')).toHaveTextContent(
                "Couldn't save. Please try again.",
            )
            expect(screen.getByRole('button', { name: /Mark as/ })).toBeEnabled()
            expect(push).not.toHaveBeenCalled()
        })
    })
})
