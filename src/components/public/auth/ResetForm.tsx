'use client'

import Link from 'next/link'
import { resetPassword } from '@/lib/student/auth-api'
import { authHref } from '@/lib/student/login-href'
import { textLink } from '../styles'
import { AuthFooter } from './AuthCard'
import { AuthFormShell } from './AuthFormShell'
import { CodeField, NewPasswordField } from './FormField'
import { useRememberedEmail } from './pending-email'
import { ResendCode } from './ResendCode'
import { useAuthForm } from './use-auth-form'
import { useFinishSignIn } from './use-finish-sign-in'

/** Sets a new password with the code from the mail. */
export const ResetForm = ({ returnTo }: { returnTo: string }) => {
    const email = useRememberedEmail()
    const finish = useFinishSignIn(returnTo)
    const { errorOf, status, ...form } = useAuthForm({
        form: 'reset',
        fields: ['code', 'password'],
        send: async ({ code, password }, element, isStillHere) =>
            finish(await resetPassword(code, password), element, isStillHere),
    })
    const restart = (
        <Link href={authHref('/forgot-password', returnTo)} className={textLink}>
            নতুন code নিন
        </Link>
    )
    return (
        <>
            <p className="mt-2 break-words text-soft">
                এই email-এ account থাকলে{' '}
                {email ? (
                    <>
                        <strong className="text-ink">{email}</strong> ঠিকানায়
                    </>
                ) : (
                    'সেখানে'
                )}{' '}
                একটা code গেছে।
            </p>
            <AuthFormShell
                {...form}
                help={status === 410 && restart}
                submit="Password বদলান"
            >
                <CodeField error={errorOf('code')} />
                <NewPasswordField
                    label="নতুন password"
                    hint="অন্তত ৮ অক্ষর। বদলালে অন্য সব device থেকে sign out হবে।"
                    error={errorOf('password')}
                />
            </AuthFormShell>
            <AuthFooter>
                <ResendCode />
            </AuthFooter>
        </>
    )
}
