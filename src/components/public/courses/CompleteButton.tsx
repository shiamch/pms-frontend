'use client'

import { useRouter } from 'next/navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import { lessonHref } from '@/lib/course-nav'
import { loginHref } from '@/lib/student/login-href'
import { SignedOutError } from '@/lib/student/student-api'
import { useCourseProgress, useStudent } from '@/lib/student/StudentProvider'

/** Marks the lesson as completed, or unmarks it. Signed out, it leads to sign-in. */
export const CompleteButton = ({
    courseSlug,
    lessonSlug,
    lessonId,
}: {
    courseSlug: string
    lessonSlug: string
    lessonId: number
}) => {
    const router = useRouter()
    const { student, ready } = useStudent()
    const { status, completed, setCompleted } = useCourseProgress(courseSlug)
    const [saving, setSaving] = useState(false)
    const [failed, setFailed] = useState(false)
    const inView = useRef(false)

    useLayoutEffect(() => {
        inView.current = true
        // Pages you leave are only hidden (Activity); forget the message then.
        return () => {
            inView.current = false
            setFailed(false)
        }
    }, [])

    const done = completed.has(lessonId)
    // Until it is known who is reading and what they completed, a press could
    // send a signed-in student to sign-in, or save the wrong thing.
    const loading = !ready || (student !== null && status === 'loading')

    const goToLogin = () => router.push(loginHref(lessonHref(courseSlug, lessonSlug)))

    const handleError = (error: unknown) => {
        if (!(error instanceof SignedOutError)) return setFailed(true)
        // Someone who has moved on to another page is not pulled away from it.
        if (inView.current) goToLogin()
    }

    const handleClick = async () => {
        if (!student) return goToLogin()
        setSaving(true)
        setFailed(false)
        await setCompleted(lessonId, !done).catch(handleError)
        setSaving(false)
    }

    return (
        <div className="mt-10">
            <button
                type="button"
                onClick={handleClick}
                disabled={loading || saving}
                className={`rounded-lg border px-4 py-2 font-medium disabled:opacity-60 ${
                    done
                        ? 'border-emerald-700 text-emerald-700 enabled:hover:bg-emerald-50'
                        : 'border-neutral-900 bg-neutral-900 text-white enabled:hover:bg-neutral-700'
                }`}
            >
                {done ? '✓ Completed' : 'Mark as complete'}
            </button>
            {failed && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                    Couldn&apos;t save. Please try again.
                </p>
            )}
        </div>
    )
}
