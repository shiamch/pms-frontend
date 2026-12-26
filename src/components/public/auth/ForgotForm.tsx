'use client'

import { useRouter } from 'next/navigation'
import { forgotPassword } from '@/lib/student/auth-api'
import { authHref } from '@/lib/student/login-href'
import { AuthFormShell } from './AuthFormShell'
import { FormField } from './FormField'
import { rememberEmail } from './pending-email'
import { useAuthForm } from './use-auth-form'

/** Asks for a code to set a new password. */
export const ForgotForm = ({ returnTo }: { returnTo: string }) => {
    const router = useRouter()
    const { errorOf, ...form } = useAuthForm({
        form: 'forgot',
        fields: ['email'],
        send: async ({ email }, _element, isStillHere) => {
            await forgotPassword(email)
            rememberEmail(email)
            if (isStillHere()) router.push(authHref('/reset-password', returnTo))
        },
    })
    return (
        <AuthFormShell {...form} submit="Code পাঠান">
            <FormField
                name="email"
                label="Email"
                type="email"
                autoComplete="email"
                error={errorOf('email')}
            />
        </AuthFormShell>
    )
}
