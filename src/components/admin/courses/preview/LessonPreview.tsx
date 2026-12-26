'use client'

import { useQuery } from '@tanstack/react-query'
import { LessonView } from '@/components/public/courses/LessonView'
import { getCourse, getLesson } from '@/lib/admin/courses-api'
import { asVisitor } from '@/lib/course-nav'
import { previewLinks } from './preview-links'
import {
    isId,
    NotPublic,
    PreviewFrame,
    PreviewNotFound,
    PreviewPending,
    retryPreview,
    useVisitorView,
} from './PreviewFrame'

/** Looks like the button for students, but there is no student here. */
const DisabledComplete = () => (
    <div className="mt-10">
        <button
            type="button"
            disabled
            className="rounded-lg border border-neutral-900 bg-neutral-900 px-4 py-2 font-medium text-white opacity-60"
        >
            Mark as complete
        </button>
    </div>
)

/** The public lesson page, filled with the saved lesson, even a draft. */
export const LessonPreview = ({
    courseId,
    lessonId,
}: {
    courseId: number
    lessonId: number
}) => {
    const { visitor, search } = useVisitorView()
    const valid = isId(courseId) && isId(lessonId)
    const courseQuery = useQuery({
        queryKey: ['course', courseId],
        queryFn: () => getCourse(courseId),
        enabled: valid,
        retry: retryPreview,
    })
    const lessonQuery = useQuery({
        queryKey: ['lesson', lessonId],
        queryFn: () => getLesson(lessonId),
        enabled: valid,
        retry: retryPreview,
    })
    const course = courseQuery.data
    const lesson = lessonQuery.data

    const retry = () => {
        if (courseQuery.isError) void courseQuery.refetch()
        if (lessonQuery.isError) void lessonQuery.refetch()
    }

    const renderPage = () => {
        if (!valid) return <PreviewNotFound />
        if (!course || !lesson)
            return (
                <PreviewPending
                    error={courseQuery.error ?? lessonQuery.error}
                    onRetry={retry}
                />
            )
        if (lesson.courseId !== courseId) return <PreviewNotFound />
        const isPublic = course.status === 'published' && lesson.status === 'published'
        if (visitor && !isPublic) return <NotPublic />
        return (
            <LessonView
                course={visitor ? asVisitor(course) : course}
                lesson={lesson}
                links={previewLinks(courseId, search)}
                showProgress={false}
                action={<DisabledComplete />}
            />
        )
    }

    return (
        <PreviewFrame
            editHref={`/admin/courses/${courseId}/lessons/${lessonId}/edit`}
            wide
        >
            {renderPage()}
        </PreviewFrame>
    )
}
