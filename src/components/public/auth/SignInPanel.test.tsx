import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { self, stubStudentBackend, testStudent } from '@/test/student-backend'

vi.mock('next/navigation', () => ({ usePathname: () => '/login', useRouter: () => ({}) }))

const renderPanel = async (message?: string) => {
    vi.resetModules()
    const { StudentProvider } = await import('@/lib/student/StudentProvider')
    const { SignInPanel } = await import('./SignInPanel')
    render(
        <StudentProvider>
            <SignInPanel returnTo="/courses/js/a" message={message} />
        </StudentProvider>,
    )
}

describe('SignInPanel', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('offers Google, and reading without an account', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderPanel()

        const google = screen.getByRole('link', { name: 'Google দিয়ে sign in' })
        expect(google.getAttribute('href')).toMatch(
            /\/student-auth\/google\?returnTo=%2Fcourses%2Fjs%2Fa$/,
        )
        expect(screen.getByRole('link', { name: 'Sign in ছাড়াই পড়ুন' })).toHaveAttribute(
            'href',
            '/courses/js/a',
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('says what went wrong', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderPanel('Sign in হয়নি। আবার চেষ্টা করুন।')
        expect(screen.getByRole('alert')).toHaveTextContent('Sign in হয়নি')
    })

    it('lets someone who is signed in go on', async () => {
        stubStudentBackend({ 'GET /self': self(testStudent) })
        await renderPanel()
        expect(await screen.findByText(testStudent.name)).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'চালিয়ে যান' })).toHaveAttribute(
            'href',
            '/courses/js/a',
        )
    })

    it('leads to a new account and back', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderPanel()
        expect(screen.getByRole('link', { name: 'নতুন account খুলুন' })).toHaveAttribute(
            'href',
            '/signup?returnTo=%2Fcourses%2Fjs%2Fa',
        )
    })
})

describe('SignUpPanel', () => {
    it('offers Google and the way to sign in', async () => {
        const { SignUpPanel } = await import('./SignUpPanel')
        render(<SignUpPanel returnTo="/courses/js/a" />)

        const google = screen.getByRole('link', { name: 'Google দিয়ে শুরু করুন' })
        expect(google.getAttribute('href')).toMatch(/returnTo=%2Fcourses%2Fjs%2Fa$/)
        expect(screen.getByRole('link', { name: 'Sign in করুন' })).toHaveAttribute(
            'href',
            '/login?returnTo=%2Fcourses%2Fjs%2Fa',
        )
    })
})
