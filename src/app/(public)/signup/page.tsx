import type { Metadata } from 'next'
import { AuthPage } from '@/components/public/auth/AuthPage'
import { SignUpPanel } from '@/components/public/auth/SignUpPanel'

/** Metadata of the page. */
export const metadata: Metadata = { title: 'নতুন account', robots: { index: false } }

/** `/signup`: a new student account. */
const SignUpPage = ({ searchParams }: PageProps<'/signup'>) => (
    <AuthPage title="নতুন account" searchParams={searchParams}>
        {(returnTo) => <SignUpPanel returnTo={returnTo} />}
    </AuthPage>
)

export default SignUpPage
