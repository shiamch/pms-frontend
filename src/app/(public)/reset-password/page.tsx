import type { Metadata } from 'next'
import { AuthPage } from '@/components/public/auth/AuthPage'
import { ResetForm } from '@/components/public/auth/ResetForm'

/** Metadata of the page. */
export const metadata: Metadata = { title: 'নতুন password', robots: { index: false } }

/** `/reset-password`: the code from the mail and the new password. */
const ResetPasswordPage = ({ searchParams }: PageProps<'/reset-password'>) => (
    <AuthPage title="নতুন password দিন" searchParams={searchParams}>
        {(returnTo) => <ResetForm returnTo={returnTo} />}
    </AuthPage>
)

export default ResetPasswordPage
