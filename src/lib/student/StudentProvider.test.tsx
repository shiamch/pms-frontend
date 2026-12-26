import { act, render, screen } from '@testing-library/react'
import { Activity } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    completed,
    self,
    status,
    stubStudentBackend,
    testStudent,
} from '@/test/student-backend'

const location = vi.hoisted(() => ({ pathname: '/courses/a' }))
vi.mock('next/navigation', () => ({ usePathname: () => location.pathname }))

const load = async () => {
    vi.resetModules()
    const provider = await import('./StudentProvider')
    const Probe = ({ slug }: { slug: string }) => {
        const { student, ready, signOut } = provider.useStudent()
        const progress = provider.useCourseProgress(slug)
        return (
            <button onClick={() => void signOut()}>
                {`${slug} ${ready ? (student?.name ?? 'nobody') : 'loading'} [${[...progress.completed]}]`}
            </button>
        )
    }
    // Two layouts, as when a hidden page is kept beside the one in view.
    const view = render(
        <>
            <provider.StudentProvider>
                <Probe slug="a" />
                <Probe slug="a" />
            </provider.StudentProvider>
            <provider.StudentProvider>
                <Probe slug="constructor" />
            </provider.StudentProvider>
        </>,
    )
    return view
}

describe('StudentProvider', () => {
    afterEach(() => {
        location.pathname = '/courses/a'
        vi.unstubAllGlobals()
    })

    it('loads the student and each course once for all layouts', async () => {
        const fetchMock = stubStudentBackend({
            'GET /self': self(testStudent),
            'GET /courses/a/progress': completed(1, 2),
            'GET /courses/constructor/progress': completed(3),
        })
        await load()

        expect(await screen.findAllByText('a Rahim Uddin [1,2]')).toHaveLength(2)
        await screen.findByText('constructor Rahim Uddin [3]')
        expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('drops the student and all progress in every layout on sign-out', async () => {
        stubStudentBackend({
            'GET /self': self(testStudent),
            'GET /courses/a/progress': completed(1, 2),
            'GET /courses/constructor/progress': completed(3),
            'POST /logout': status(204),
        })
        await load()
        const button = await screen.findByText('constructor Rahim Uddin [3]')
        await act(async () => button.click())

        expect(screen.getAllByText('a nobody []')).toHaveLength(2)
        expect(screen.getByText('constructor nobody []')).toBeInTheDocument()
    })

    it('ignores progress that arrives after sign-out', async () => {
        let answer: (response: Response) => void = () => {}
        stubStudentBackend({
            'GET /self': self(testStudent),
            'GET /courses/a/progress': () =>
                new Promise<Response>((resolve) => (answer = resolve)),
            'GET /courses/constructor/progress': completed(3),
            'POST /logout': status(204),
        })
        await load()
        const button = await screen.findByText('constructor Rahim Uddin [3]')
        await act(async () => button.click())
        await act(async () => answer(Response.json({ completedLessonIds: [1] })))

        expect(screen.getAllByText('a nobody []')).toHaveLength(2)
    })

    it('asks again when the browser restores the page from its cache', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await load()
        await screen.findByText('constructor nobody []')

        stubStudentBackend({
            'GET /self': self(testStudent),
            'GET /courses/a/progress': completed(1),
            'GET /courses/constructor/progress': completed(),
        })
        const restored = Object.assign(new Event('pageshow'), { persisted: true })
        act(() => void window.dispatchEvent(restored))

        expect(await screen.findAllByText('a Rahim Uddin [1]')).toHaveLength(2)
    })

    it('asks nothing for a hidden page that returns after sign-out', async () => {
        vi.resetModules()
        const provider = await import('./StudentProvider')
        const Page = ({ slug }: { slug: string }) => {
            const { student, signOut } = provider.useStudent()
            const { completed: done } = provider.useCourseProgress(slug)
            return (
                <button onClick={() => void signOut()}>
                    {`${slug} ${student?.name ?? 'nobody'} [${[...done]}]`}
                </button>
            )
        }
        // The same element each time, as Next.js keeps it: showing it renders nothing new.
        const page = <Page slug="a" />
        const app = (mode: 'visible' | 'hidden') => (
            <provider.StudentProvider>
                <Activity mode={mode}>{page}</Activity>
                <Page slug="b" />
            </provider.StudentProvider>
        )
        const fetchMock = stubStudentBackend({
            'GET /self': self(testStudent),
            'GET /courses/a/progress': completed(1),
            'GET /courses/b/progress': completed(2),
            'POST /logout': status(204),
        })
        const { rerender } = render(app('visible'))
        await screen.findByText('a Rahim Uddin [1]')
        const button = await screen.findByText('b Rahim Uddin [2]')

        rerender(app('hidden'))
        await act(async () => button.click())
        fetchMock.mockClear()
        await act(async () => rerender(app('visible')))

        expect(screen.getByText('a nobody []')).toBeInTheDocument()
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('asks once more on the next navigation after a failed lookup', async () => {
        vi.resetModules()
        const { StudentProvider, useStudent } = await import('./StudentProvider')
        const Name = () => {
            const { student, ready } = useStudent()
            return <p>{ready ? (student?.name ?? 'nobody') : 'loading'}</p>
        }
        const app = () => (
            <StudentProvider>
                <Name />
                <Name />
            </StudentProvider>
        )
        const failing = stubStudentBackend({})
        const { rerender } = render(app())
        expect(await screen.findAllByText('nobody')).toHaveLength(2)
        rerender(app())
        expect(failing).toHaveBeenCalledTimes(1)

        const working = stubStudentBackend({ 'GET /self': self(testStudent) })
        location.pathname = '/courses/b'
        rerender(app())
        expect(await screen.findAllByText(testStudent.name)).toHaveLength(2)

        location.pathname = '/courses/c'
        await act(async () => rerender(app()))
        expect(working).toHaveBeenCalledTimes(1)
    })

    it('does not ask again on navigation when nobody is signed in', async () => {
        const fetchMock = stubStudentBackend({ 'GET /self': self(null) })
        vi.resetModules()
        const { StudentProvider } = await import('./StudentProvider')
        const { rerender } = render(<StudentProvider>a</StudentProvider>)
        await act(async () => {})
        location.pathname = '/courses/b'
        await act(async () => rerender(<StudentProvider>b</StudentProvider>))
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('shows a new sign-in over a lookup that is still running', async () => {
        let answer: (response: Response) => void = () => {}
        stubStudentBackend({
            'GET /self': () => new Promise<Response>((resolve) => (answer = resolve)),
            'GET /courses/a/progress': completed(7),
            'GET /courses/constructor/progress': completed(),
        })
        await load()
        const { signedIn } = await import('./StudentProvider')

        act(() => signedIn(testStudent))
        await act(async () => answer(Response.json({ student: null })))

        const [first] = await screen.findAllByText(`a ${testStudent.name} [7]`)
        expect(first).toBeInTheDocument()
    })
})
