import type { Metadata } from 'next'
import { AuthPage } from '@/components/public/auth/AuthPage'
import { SignInPanel } from '@/components/public/auth/SignInPanel'

/** Metadata of the sign-in page. */
export const metadata: Metadata = {
    title: 'Sign in',
    robots: { index: false },
}

const messageOf = (error: string | string[] | undefined) => {
    if (error === 'google') return 'Sign in হয়নি। আবার চেষ্টা করুন।'
    if (error === 'unavailable') return 'এখন Google দিয়ে sign in করা যাচ্ছে না।'
    return undefined
}

/** `/login`: sign-in for students. The owner signs in at `/admin/login`. */
const LoginPage = ({ searchParams }: PageProps<'/login'>) => (
    <AuthPage title="Sign in করুন" searchParams={searchParams}>
        {(returnTo, { error }) => (
            <SignInPanel returnTo={returnTo} message={messageOf(error)} />
        )}
    </AuthPage>
)

export default LoginPage
