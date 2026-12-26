'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { bnNumber } from '@/lib/bangla'
import { useCourseProgress } from '@/lib/student/StudentProvider'
import { Icon } from '../Icon'

const markClass =
    'grid size-8 shrink-0 place-items-center rounded-full text-[0.9375rem] font-semibold'

const NumberMark = ({ number }: { number: number }) => (
    <span className={`${markClass} bg-tint text-brand-dark`}>{bnNumber(number)}</span>
)

const ProgressMark = ({
    courseSlug,
    lessonId,
    number,
}: {
    courseSlug: string
    lessonId: number
    number: number
}) => {
    const { completed } = useCourseProgress(courseSlug)
    if (!completed.has(lessonId)) return <NumberMark number={number} />
    return (
        <span
            role="img"
            aria-label="শেষ করেছেন"
            className={`${markClass} bg-done-soft text-done`}
        >
            <Icon name="check" />
        </span>
    )
}

/** A numbered lesson that opens on a click. Completed ones get a check mark. */
export const LessonRow = ({
    href,
    lesson,
    number,
    progressOf,
    note,
}: {
    href: string
    lesson: { id: number; title: string }
    /** Place in the whole course, from 1. */
    number: number
    /** Slug of the course, to show what the student completed. */
    progressOf?: string
    note: ReactNode
}) => (
    <Link
        href={href}
        className="flex min-h-14 items-center gap-3.5 py-2 hover:text-brand"
    >
        {progressOf ? (
            <ProgressMark courseSlug={progressOf} lessonId={lesson.id} number={number} />
        ) : (
            <NumberMark number={number} />
        )}
        <span className="min-w-0 flex-1 font-medium break-words">{lesson.title}</span>
        <span className="max-w-2/5 text-right text-[0.9375rem] text-muted">{note}</span>
    </Link>
)
