'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLayoutEffect, useState } from 'react'
import { lessonHref, type LessonNav } from '@/lib/course-nav'
import { loginHref } from '@/lib/student/login-href'
import { SignedOutError } from '@/lib/student/student-api'
import { useCourseProgress, useStudent } from '@/lib/student/StudentProvider'
import { Icon } from '../Icon'
import { primaryButton, textLink } from '../styles'
import { useStillHere } from '../use-still-here'
import { LessonNext, NextLink } from './LessonNext'

/**
 * How to go on from a lesson. A visitor just goes to the next one; a signed-in
 * student completes this one on the way, and can take that back.
 */
export const LessonActions = ({
    courseSlug,
    lessonSlug,
    lessonId,
    nav,
}: {
    courseSlug: string
    lessonSlug: string
    lessonId: number
    nav: LessonNav
}) => {
    const router = useRouter()
    const { student, ready } = useStudent()
    const { status, completed, setCompleted } = useCourseProgress(courseSlug)
    const [saving, setSaving] = useState<'complete' | 'undo' | null>(null)
    const [failed, setFailed] = useState(false)
    const startWaiting = useStillHere()

    // Pages you leave are only hidden (Activity); forget the message then.
    useLayoutEffect(() => () => setFailed(false), [])

    const login = loginHref(lessonHref(courseSlug, lessonSlug))
    const { next } = nav

    const handleError = (error: unknown, isStillHere: () => boolean) => {
        if (!(error instanceof SignedOutError)) return setFailed(true)
        // Someone who has moved on to another page is not pulled away from it.
        if (isStillHere()) router.push(login)
    }

    const save = async (action: 'complete' | 'undo') => {
        const isStillHere = startWaiting()
        setSaving(action)
        setFailed(false)
        try {
            await setCompleted(lessonId, action === 'complete')
            if (action === 'complete' && next && isStillHere()) router.push(next.href)
        } catch (error) {
            handleError(error, isStillHere)
        }
        setSaving(null)
    }

    // The mark changes before it is saved, so while saving it says nothing.
    const done = saving ? saving === 'undo' : completed.has(lessonId)

    const renderStudentActions = () => {
        if (done)
            return (
                <>
                    <span className="inline-flex items-center gap-1.5 font-medium text-done">
                        <Icon name="check" />
                        শেষ করেছেন
                    </span>
                    <button
                        type="button"
                        onClick={() => save('undo')}
                        disabled={saving !== null}
                        className="min-h-11 px-1 text-base text-muted underline underline-offset-4 hover:text-ink disabled:opacity-60"
                    >
                        বাতিল করুন
                    </button>
                    <NextLink next={next} courseHref={nav.courseHref} />
                </>
            )
        return (
            <button
                type="button"
                onClick={() => save('complete')}
                disabled={saving !== null || status === 'loading'}
                className={`${primaryButton} w-full sm:w-auto`}
            >
                {next ? 'শেষ করে পরেরটায় যান' : 'শেষ করুন'}
                <Icon name={next ? 'arrow' : 'check'} />
            </button>
        )
    }

    return (
        <>
            <LessonNext nav={nav}>
                {student ? renderStudentActions() : undefined}
            </LessonNext>
            {failed && (
                <p role="alert" className="mt-3 text-right text-red-700">
                    জমা হয়নি। আবার চেষ্টা করুন।
                </p>
            )}
            {ready && !student && (
                <p className="mt-4 text-base text-soft sm:text-right">
                    শেষ করা lesson জমা রাখতে{' '}
                    <Link href={login} className={textLink}>
                        sign in করুন
                    </Link>
                </p>
            )}
        </>
    )
}
