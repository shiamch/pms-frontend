'use client'

import { bnNumber } from '@/lib/bangla'
import { progressOf } from '@/lib/student/progress'
import { useCourseProgress, useStudent } from '@/lib/student/StudentProvider'
import { Icon } from '../Icon'

/** How far the signed-in student is. Renders nothing until that is known. */
export const CourseProgress = ({
    courseSlug,
    lessonIds,
    barOnly = false,
    className = '',
}: {
    courseSlug: string
    /** The published lessons of the course. */
    lessonIds: number[]
    /** Leaves out the words above the bar. */
    barOnly?: boolean
    className?: string
}) => {
    const { student } = useStudent()
    const { status, completed } = useCourseProgress(courseSlug)
    const { done, total, percent } = progressOf(lessonIds, completed)
    if (!student || status !== 'loaded' || total === 0) return null

    const words = `${bnNumber(total)}টির মধ্যে ${bnNumber(done)}টি শেষ`
    return (
        <div className={className}>
            {!barOnly && (
                <p className="mb-2 flex justify-between gap-4 text-base font-medium">
                    <span>{words}</span>
                    <span>{bnNumber(percent)}%</span>
                </p>
            )}
            <progress
                value={percent}
                max={100}
                aria-label="Course-এর progress"
                aria-valuetext={words}
                className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-[#d3ddee] [&::-moz-progress-bar]:bg-brand [&::-webkit-progress-bar]:bg-[#d3ddee] [&::-webkit-progress-value]:bg-brand"
            />
        </div>
    )
}

/** Check mark of one completed lesson in the outline beside a lesson. */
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
        <span role="img" aria-label="শেষ করেছেন" className="self-center text-done">
            <Icon name="check" className="size-4.5" />
        </span>
    )
}
