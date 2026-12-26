import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { completed, self, stubStudentBackend, testStudent } from '@/test/student-backend'

vi.mock('next/navigation', () => ({ usePathname: () => '/courses/js' }))

const lessons = [
    { id: 1, title: 'শুরু', href: '/courses/js/a' },
    { id: 2, title: 'Variable', href: '/courses/js/b' },
]

const renderButton = async (showProgress = true) => {
    vi.resetModules()
    const { StudentProvider } = await import('@/lib/student/StudentProvider')
    const { StartButton } = await import('./StartButton')
    render(
        <StudentProvider>
            <StartButton courseSlug="js" lessons={lessons} showProgress={showProgress} />
        </StudentProvider>,
    )
}

const signedIn = (...ids: number[]) =>
    stubStudentBackend({
        'GET /self': self(testStudent),
        'GET /courses/js/progress': completed(...ids),
    })

const expectLink = async (name: string, href: string) =>
    expect(await screen.findByRole('link', { name })).toHaveAttribute('href', href)

describe('StartButton', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('starts with the first lesson for a visitor', async () => {
        stubStudentBackend({ 'GET /self': self(null) })
        await renderButton()
        await expectLink('প্রথম lesson শুরু করুন', '/courses/js/a')
    })

    it('goes on where the student stopped', async () => {
        signedIn(1)
        await renderButton()
        await expectLink('Variable থেকে পড়ুন', '/courses/js/b')
    })

    it('offers to read again when all is completed', async () => {
        signedIn(1, 2)
        await renderButton()
        await expectLink('আবার পড়ুন', '/courses/js/a')
    })

    it('knows no student in the preview', async () => {
        signedIn(1)
        await renderButton(false)
        await new Promise((resolve) => setTimeout(resolve, 20))
        await expectLink('প্রথম lesson শুরু করুন', '/courses/js/a')
    })
})
