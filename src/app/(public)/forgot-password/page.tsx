import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthFooter } from '@/components/public/auth/AuthCard'
import { AuthPage } from '@/components/public/auth/AuthPage'
import { ForgotForm } from '@/components/public/auth/ForgotForm'
import { textLink } from '@/components/public/styles'
import { loginHref } from '@/lib/student/login-href'

/** Metadata of the page. */
export const metadata: Metadata = {
    title: 'Password ভুলে গেছেন?',
    robots: { index: false },
}

/** `/forgot-password`: asks for a code to set a new password. */
const ForgotPasswordPage = ({ searchParams }: PageProps<'/forgot-password'>) => (
    <AuthPage title="Password ভুলে গেছেন?" searchParams={searchParams}>
        {(returnTo) => (
            <>
                <p className="mt-2 text-soft">
                    Account-এর email লিখুন। নতুন password দেওয়ার জন্য একটা code পাঠাব।
                </p>
                <ForgotForm returnTo={returnTo} />
                <AuthFooter>
                    <Link href={loginHref(returnTo)} className={textLink}>
                        Sign in-এ ফিরে যান
                    </Link>
                </AuthFooter>
            </>
        )}
    </AuthPage>
)

export default ForgotPasswordPage
