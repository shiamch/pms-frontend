import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SignInPanel } from '@/components/public/SignInPanel'
import { safeReturnTo } from '@/lib/student/login-href'

/** Metadata of the sign-in page. */
export const metadata: Metadata = {
    title: 'Sign in',
    robots: { index: false },
}

const messageOf = (error: string | string[] | undefined) => {
    if (error === 'google') return "Sign-in didn't work. Please try again."
    if (error === 'unavailable') return "Sign-in isn't available right now."
    return undefined
}

const Panel = async ({ searchParams }: PageProps<'/login'>) => {
    const { error, returnTo } = await searchParams
    return <SignInPanel returnTo={safeReturnTo(returnTo)} message={messageOf(error)} />
}

/** `/login`: sign-in for students. The owner signs in at `/admin/login`. */
const LoginPage = (props: PageProps<'/login'>) => (
    <>
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Sign in</h1>
        <Suspense fallback={<p className="text-neutral-500">Loading…</p>}>
            <Panel {...props} />
        </Suspense>
    </>
)

export default LoginPage
