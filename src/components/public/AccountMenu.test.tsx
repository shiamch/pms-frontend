import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { self, status, stubStudentBackend, testStudent } from '@/test/student-backend'

const location = vi.hoisted(() => ({ pathname: '', search: '' }))
vi.mock('next/navigation', () => ({
    usePathname: () => location.pathname,
    useSearchParams: () => new URLSearchParams(location.search),
}))

const renderMenu = async () => {
    vi.resetModules()
    const { StudentProvider } = await import('@/lib/student/StudentProvider')
    const { AccountMenu } = await import('./AccountMenu')
    return render(
        <StudentProvider>
            <AccountMenu />
        </StudentProvider>,
    )
}

const signInHref = async () =>
    (await screen.findByRole('link', { name: 'Sign in' })).getAttribute('href')!

describe('AccountMenu', () => {
    beforeEach(() => {
        location.pathname = `/courses/${encodeURIComponent('আ')}`
        location.search = 'x=1'
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it('links to sign-in and back to this page when signed out', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderMenu()

        const href = await signInHref()
        expect(new URLSearchParams(href.split('?')[1]).get('returnTo')).toBe(
            `/courses/${encodeURIComponent('আ')}?x=1`,
        )
    })

    it.each(['/login', '/signup/code'])('keeps the returnTo of %s', async (path) => {
        location.pathname = path
        location.search = 'error=google&returnTo=%2Fcourses%2Fa'
        stubStudentBackend({ 'GET /self': self(null) })
        await renderMenu()

        expect(await signInHref()).toBe('/login?returnTo=%2Fcourses%2Fa')
    })

    it('shows neither state before it is known', async () => {
        stubStudentBackend({ 'GET /self': () => new Promise<Response>(() => {}) })
        await renderMenu()

        expect(screen.queryByText('Sign in')).not.toBeInTheDocument()
        expect(screen.queryByText('Log out')).not.toBeInTheDocument()
    })

    it('shows the name and picture, and logs out', async () => {
        stubStudentBackend({
            'GET /self': self(testStudent),
            'POST /logout': status(204),
        })
        const { container } = await renderMenu()

        expect(await screen.findByText(testStudent.name)).toBeInTheDocument()
        expect(container.querySelector('img')).toHaveAttribute(
            'referrerpolicy',
            'no-referrer',
        )
        await userEvent.click(screen.getByText(testStudent.name))
        await userEvent.click(screen.getByRole('button', { name: 'Log out' }))

        await signInHref()
        expect(screen.queryByText(testStudent.name)).not.toBeInTheDocument()
    })

    it('stays signed in and says so when logging out fails', async () => {
        stubStudentBackend({ 'GET /self': self(testStudent) })
        await renderMenu()

        await userEvent.click(await screen.findByText(testStudent.name))
        await userEvent.click(screen.getByRole('button', { name: 'Log out' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Log out হয়নি। আবার চেষ্টা করুন।',
        )
        expect(screen.getByText(testStudent.name)).toBeInTheDocument()
    })

    it('closes on Escape and on a click outside', async () => {
        stubStudentBackend({ 'GET /self': self(testStudent) })
        const { container } = await renderMenu()
        const name = await screen.findByText(testStudent.name)
        const menu = container.querySelector('details')!

        await userEvent.click(name)
        expect(menu.open).toBe(true)
        await userEvent.keyboard('{Escape}')
        expect(menu.open).toBe(false)

        await userEvent.click(name)
        await userEvent.click(document.body)
        expect(menu.open).toBe(false)
    })

    it('shows "Sign in" and no error when the backend fails', async () => {
        stubStudentBackend({})
        await renderMenu()

        await signInHref()
        await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    })
})
