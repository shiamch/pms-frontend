'use client'

import { useQuery } from '@tanstack/react-query'
import { LessonNext } from '@/components/public/courses/LessonNext'
import { LessonView } from '@/components/public/courses/LessonView'
import { getCourse, getLesson } from '@/lib/admin/courses-api'
import { asVisitor, lessonNav } from '@/lib/course-nav'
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
        const shown = visitor ? asVisitor(course) : course
        const links = previewLinks(courseId, search)
        return (
            <LessonView
                course={shown}
                lesson={lesson}
                links={links}
                showProgress={false}
                action={<LessonNext nav={lessonNav(shown, lesson.slug, links)} />}
            />
        )
    }

    return (
        <PreviewFrame editHref={`/admin/courses/${courseId}/lessons/${lessonId}/edit`}>
            {renderPage()}
        </PreviewFrame>
    )
}
