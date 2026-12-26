'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import { loginHref, safeReturnTo } from '@/lib/student/login-href'
import { useStudent } from '@/lib/student/StudentProvider'
import type { Student } from '@/types/student'

// Rendered only in the browser, so reading the URL never holds up a page.
const SignInLink = () => {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const query = searchParams.toString()
    const returnTo =
        pathname === '/login'
            ? safeReturnTo(searchParams.get('returnTo'))
            : `${pathname}${query && `?${query}`}`
    return (
        <Link
            href={loginHref(returnTo)}
            className="text-neutral-600 hover:text-neutral-900"
        >
            Sign in
        </Link>
    )
}

const avatarClass = 'size-7 shrink-0 rounded-full bg-neutral-200'

const Avatar = ({ student }: { student: Student }) => {
    if (!student.avatarUrl)
        return (
            <span
                aria-hidden
                className={`${avatarClass} grid place-items-center text-sm font-medium`}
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
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-neutral-100 disabled:opacity-60"
            >
                Log out
            </button>
            {failed && (
                <p role="alert" className="px-3 py-2 text-red-700">
                    Couldn&apos;t log out. Please try again.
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
            <summary className="flex cursor-pointer list-none items-center gap-2 text-neutral-600 hover:text-neutral-900 [&::-webkit-details-marker]:hidden">
                <Avatar student={student} />
                <span className="sr-only max-w-32 truncate sm:not-sr-only">
                    {student.name}
                </span>
            </summary>
            <div className="absolute right-0 z-10 mt-2 w-56 rounded-lg border border-neutral-200 bg-background p-1 text-sm shadow-lg">
                <p className="truncate px-3 py-2 text-neutral-500">{student.email}</p>
                <LogOutButton signOut={signOut} />
            </div>
        </details>
    )
}

/** Header corner: "Sign in", or the student's picture with a log-out menu. */
export const AccountMenu = () => {
    const { student, ready, signOut } = useStudent()
    // Keeps the space, so the header does not jump when the answer arrives.
    if (!ready) return <span aria-hidden className="h-6 w-12" />
    if (!student) return <SignInLink />
    return <StudentMenu student={student} signOut={signOut} />
}
