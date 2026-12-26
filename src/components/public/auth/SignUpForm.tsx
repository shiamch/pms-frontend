'use client'

import { useRouter } from 'next/navigation'
import { signUp } from '@/lib/student/auth-api'
import { authHref } from '@/lib/student/login-href'
import { AuthFormShell } from './AuthFormShell'
import { FormField, NewPasswordField } from './FormField'
import { rememberEmail } from './pending-email'
import { clearPassword, useAuthForm } from './use-auth-form'

/** Asks for a new account; the next page asks for the mailed code. */
export const SignUpForm = ({ returnTo }: { returnTo: string }) => {
    const router = useRouter()
    const { errorOf, ...form } = useAuthForm({
        form: 'signUp',
        fields: ['firstName', 'lastName', 'email', 'password'],
        send: async (values, element, isStillHere) => {
            await signUp(values)
            // The page is kept hidden, for whoever wants to correct the email.
            clearPassword(element)
            rememberEmail(values.email)
            if (isStillHere()) router.push(authHref('/signup/code', returnTo))
        },
    })
    return (
        <AuthFormShell {...form} submit="Account খুলুন">
            <div className="grid gap-4.5 sm:grid-cols-2 sm:gap-3.5">
                <FormField
                    name="firstName"
                    label="নামের প্রথম অংশ"
                    type="text"
                    autoComplete="given-name"
                    error={errorOf('firstName')}
                />
                <FormField
                    name="lastName"
                    label="নামের শেষ অংশ"
                    type="text"
                    autoComplete="family-name"
                    error={errorOf('lastName')}
                />
            </div>
            <FormField
                name="email"
                label="Email"
                type="email"
                autoComplete="email"
                error={errorOf('email')}
            />
            <NewPasswordField
                label="Password"
                hint="অন্তত ৮ অক্ষর"
                error={errorOf('password')}
            />
        </AuthFormShell>
    )
}
