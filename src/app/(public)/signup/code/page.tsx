import type { Metadata } from 'next'
import { AuthPage } from '@/components/public/auth/AuthPage'
import { CodeForm } from '@/components/public/auth/CodeForm'

/** Metadata of the page. */
export const metadata: Metadata = { title: 'Email দেখুন', robots: { index: false } }

/** `/signup/code`: the code that finishes a signup. */
const SignUpCodePage = ({ searchParams }: PageProps<'/signup/code'>) => (
    <AuthPage title="Email দেখুন" searchParams={searchParams}>
        {(returnTo) => <CodeForm returnTo={returnTo} />}
    </AuthPage>
)

export default SignUpCodePage
