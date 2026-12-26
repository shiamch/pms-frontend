'use client'

import Link from 'next/link'
import { signIn } from '@/lib/student/auth-api'
import { authHref } from '@/lib/student/login-href'
import { textLink } from '../styles'
import { AuthFormShell } from './AuthFormShell'
import { FormField } from './FormField'
import { clearPassword, useAuthForm } from './use-auth-form'
import { useFinishSignIn } from './use-finish-sign-in'

/** Signs in with an email and a password. */
export const SignInForm = ({ returnTo }: { returnTo: string }) => {
    const finish = useFinishSignIn(returnTo)
    const { errorOf, ...form } = useAuthForm({
        form: 'signIn',
        fields: ['email', 'password'],
        isFilledOnly: ['password'],
        send: async ({ email, password }, element, isStillHere) => {
            try {
                finish(await signIn(email, password), element, isStillHere)
            } catch (error) {
                clearPassword(element)
                throw error
            }
        },
    })
    return (
        <AuthFormShell {...form} submit="Sign in">
            <FormField
                name="email"
                label="Email"
                type="email"
                autoComplete="email"
                error={errorOf('email')}
            />
            <FormField
                name="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                error={errorOf('password') && 'Password লিখুন।'}
                aside={
                    <Link
                        href={authHref('/forgot-password', returnTo)}
                        className={`${textLink} text-base`}
                    >
                        ভুলে গেছেন?
                    </Link>
                }
            />
        </AuthFormShell>
    )
}
