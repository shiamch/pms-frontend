'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import { isAuthPath, loginHref, safeReturnTo } from '@/lib/student/login-href'
import { useStudent } from '@/lib/student/StudentProvider'
import type { Student } from '@/types/student'

// Rendered only in the browser, so reading the URL never holds up a page.
const SignInLink = () => {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const query = searchParams.toString()
    const returnTo = isAuthPath(pathname)
        ? safeReturnTo(searchParams.get('returnTo'))
        : `${pathname}${query && `?${query}`}`
    return (
        <Link
            href={loginHref(returnTo)}
            className="inline-flex min-h-11 items-center rounded-[10px] border border-line-strong bg-white px-3 font-semibold whitespace-nowrap hover:bg-tint sm:px-4"
        >
            Sign in
        </Link>
    )
}

const avatarClass = 'size-10 shrink-0 rounded-full bg-brand text-white'

const Avatar = ({ student }: { student: Student }) => {
    if (!student.avatarUrl)
        return (
            <span
                aria-hidden
                className={`${avatarClass} grid place-items-center font-semibold`}
            >
                {[...student.name][0]}
            </span>
        )
    return (
        // eslint-disable-next-line @next/next/no-img-element -- small picture on Google's host
        <img
            src={student.avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            className={avatarClass}
        />
    )
}

const LogOutButton = ({ signOut }: { signOut: () => Promise<void> }) => {
    const [leaving, setLeaving] = useState(false)
    const [failed, setFailed] = useState(false)

    // On success this button is gone, so only a failure needs handling.
    const handleClick = () => {
        setLeaving(true)
        setFailed(false)
        signOut().catch(() => {
            setLeaving(false)
            setFailed(true)
        })
    }

    return (
        <>
            <button
                type="button"
                onClick={handleClick}
                disabled={leaving}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-tint disabled:opacity-60"
            >
                Log out
            </button>
            {failed && (
                <p role="alert" className="px-3 py-2 text-red-700">
                    Log out হয়নি। আবার চেষ্টা করুন।
                </p>
            )}
        </>
    )
}

const StudentMenu = ({
    student,
    signOut,
}: {
    student: Student
    signOut: () => Promise<void>
}) => {
    const menu = useRef<HTMLDetailsElement>(null)

    useLayoutEffect(() => {
        const element = menu.current
        const close = () => element?.removeAttribute('open')
        const closeOutside = ({ target }: Event) => {
            if (!element?.contains(target as Node)) close()
        }
        const closeOnEscape = ({ key }: KeyboardEvent) => {
            if (key === 'Escape') close()
        }
        document.addEventListener('pointerdown', closeOutside)
        document.addEventListener('keydown', closeOnEscape)
        // Pages you leave are only hidden (Activity), so an open menu would stay open.
        return () => {
            document.removeEventListener('pointerdown', closeOutside)
            document.removeEventListener('keydown', closeOnEscape)
            close()
        }
    }, [])

    return (
        <details ref={menu} className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
                <Avatar student={student} />
                <span className="sr-only max-w-32 truncate sm:not-sr-only">
                    {student.name}
                </span>
            </summary>
            <div className="absolute right-0 z-10 mt-2 w-56 rounded-lg border border-line bg-white p-1 text-base shadow-lg">
                <p className="truncate px-3 py-2 text-muted">{student.email}</p>
                <LogOutButton signOut={signOut} />
            </div>
        </details>
    )
}

/** Header corner: "Sign in", or the student's picture with a log-out menu. */
export const AccountMenu = () => {
    const { student, ready, signOut } = useStudent()
    // Keeps the space, so the header does not jump when the answer arrives.
    if (!ready) return <span aria-hidden className="h-11 w-[5.25rem]" />
    if (!student) return <SignInLink />
    return <StudentMenu student={student} signOut={signOut} />
}
