'use client'

import Link from 'next/link'
import { verifySignUp } from '@/lib/student/auth-api'
import { authHref } from '@/lib/student/login-href'
import { textLink } from '../styles'
import { AuthFooter } from './AuthCard'
import { AuthFormShell } from './AuthFormShell'
import { CodeField } from './FormField'
import { useRememberedEmail } from './pending-email'
import { ResendCode } from './ResendCode'
import { useAuthForm } from './use-auth-form'
import { useFinishSignIn } from './use-finish-sign-in'

/** Finishes a signup with the code from the mail. */
export const CodeForm = ({ returnTo }: { returnTo: string }) => {
    const email = useRememberedEmail()
    const finish = useFinishSignIn(returnTo)
    const { errorOf, status, ...form } = useAuthForm({
        form: 'code',
        fields: ['code'],
        send: async ({ code }, element, isStillHere) =>
            finish(await verifySignUp(code), element, isStillHere),
    })

    const helpFor = () => {
        if (status === 409)
            return (
                <Link href={authHref('/login', returnTo)} className={textLink}>
                    Sign in-এ যান
                </Link>
            )
        if (status !== 410) return undefined
        return (
            <Link href={authHref('/signup', returnTo)} className={textLink}>
                আবার শুরু করুন
            </Link>
        )
    }

    return (
        <>
            <p className="mt-2 break-words text-soft">
                {email ? (
                    <>
                        <strong className="text-ink">{email}</strong> ঠিকানায়
                    </>
                ) : (
                    'আপনার email-এ'
                )}{' '}
                একটা email পাঠিয়েছি। তাতে থাকা code-টা ১৫ মিনিটের মধ্যে লিখুন।
            </p>
            <AuthFormShell {...form} help={helpFor()} submit="নিশ্চিত করুন">
                <CodeField error={errorOf('code')} />
            </AuthFormShell>
            <AuthFooter>
                <ResendCode />
                <p>
                    Email ভুল লিখেছেন?{' '}
                    <Link href={authHref('/signup', returnTo)} className={textLink}>
                        ফিরে গিয়ে ঠিক করুন
                    </Link>
                </p>
            </AuthFooter>
        </>
    )
}
