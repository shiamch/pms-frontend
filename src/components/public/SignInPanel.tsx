'use client'

import Link from 'next/link'
import { useStudent } from '@/lib/student/StudentProvider'
import { GoogleButton } from './GoogleButton'

/** The sign-in button, or a way onward for someone already signed in. */
export const SignInPanel = ({
    returnTo,
    message,
}: {
    /** Already checked with `safeReturnTo`. */
    returnTo: string
    message?: string
}) => {
    const { student } = useStudent()
    if (student)
        return (
            <>
                <p className="mb-6 break-words">
                    You are signed in as <strong>{student.name}</strong>.
                </p>
                <Link
                    href={returnTo}
                    className="inline-block rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700"
                >
                    Continue
                </Link>
            </>
        )

    return (
        <>
            {message && (
                <p
                    role="alert"
                    className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-amber-900"
                >
                    {message}
                </p>
            )}
            <p className="mb-6 text-neutral-600">
                Sign in to keep track of the lessons you have completed. Reading needs no
                account.
            </p>
            <GoogleButton returnTo={returnTo} />
        </>
    )
}
