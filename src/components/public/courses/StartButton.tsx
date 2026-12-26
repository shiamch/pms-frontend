'use client'

import Link from 'next/link'
import { resumeAt, type LessonLink } from '@/lib/course-nav'
import { useCourseProgress } from '@/lib/student/StudentProvider'
import { Icon } from '../Icon'
import { primaryButton } from '../styles'

type StartLesson = LessonLink & { id: number }

const NOTHING = new Set<number>()

const LABELS = {
    start: () => 'প্রথম lesson শুরু করুন',
    resume: (title: string) => `${title} থেকে পড়ুন`,
    again: () => 'আবার পড়ুন',
}

const StartLink = ({
    lessons,
    completed,
}: {
    lessons: StartLesson[]
    completed: Set<number>
}) => {
    const target = resumeAt(lessons, completed)
    if (!target) return null
    const { lesson, state } = target
    return (
        <Link
            href={lesson.href}
            className={`${primaryButton} w-full py-2 sm:w-auto sm:max-w-full`}
        >
            <span className="min-w-0 break-words">{LABELS[state](lesson.title)}</span>
            <Icon name="arrow" />
        </Link>
    )
}

const ResumeLink = ({
    courseSlug,
    lessons,
}: {
    courseSlug: string
    lessons: StartLesson[]
}) => {
    const { completed } = useCourseProgress(courseSlug)
    return <StartLink lessons={lessons} completed={completed} />
}

/**
 * Opens the first lesson, or the first one a signed-in student has left. Without
 * `showProgress`, always the first.
 */
export const StartButton = ({
    courseSlug,
    lessons,
    showProgress,
}: {
    courseSlug: string
    lessons: StartLesson[]
    showProgress: boolean
}) =>
    showProgress ? (
        <ResumeLink courseSlug={courseSlug} lessons={lessons} />
    ) : (
        <StartLink lessons={lessons} completed={NOTHING} />
    )
