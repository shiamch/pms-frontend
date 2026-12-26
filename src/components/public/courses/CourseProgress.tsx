'use client'

import { progressOf } from '@/lib/student/progress'
import { useCourseProgress, useStudent } from '@/lib/student/StudentProvider'

/** How far the signed-in student is. Renders nothing until that is known. */
export const CourseProgress = ({
    courseSlug,
    lessonIds,
}: {
    courseSlug: string
    /** The published lessons of the course. */
    lessonIds: number[]
}) => {
    const { student } = useStudent()
    const { status, completed } = useCourseProgress(courseSlug)
    const { done, total, percent } = progressOf(lessonIds, completed)
    if (!student || status !== 'loaded' || total === 0) return null

    return (
        <div className="mb-8">
            <p className="mb-2 flex justify-between gap-4 text-sm text-neutral-600">
                <span>
                    {done} of {total} lessons completed
                </span>
                <span>{percent}%</span>
            </p>
            <progress
                value={percent}
                max={100}
                aria-label="Course progress"
                className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-neutral-200 [&::-moz-progress-bar]:bg-emerald-600 [&::-webkit-progress-bar]:bg-neutral-200 [&::-webkit-progress-value]:bg-emerald-600"
            />
        </div>
    )
}

/** Check mark of one completed lesson in the course outline. */
export const LessonCheck = ({
    courseSlug,
    lessonId,
}: {
    courseSlug: string
    lessonId: number
}) => {
    const { completed } = useCourseProgress(courseSlug)
    if (!completed.has(lessonId)) return null
    return (
        <span
            role="img"
            aria-label="Completed"
            className="text-emerald-700 in-aria-[current=page]:text-emerald-400"
        >
            ✓
        </span>
    )
}
