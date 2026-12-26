'use client'

import { useQuery } from '@tanstack/react-query'
import { CourseView } from '@/components/public/courses/CourseView'
import { getCourse } from '@/lib/admin/courses-api'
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

/** The public course page, filled with the saved course, drafts too. */
export const CoursePreview = ({ courseId }: { courseId: number }) => {
    const { visitor, search } = useVisitorView()
    const query = useQuery({
        queryKey: ['course', courseId],
        queryFn: () => getCourse(courseId),
        enabled: isId(courseId),
        retry: retryPreview,
    })
    const course = query.data

    const renderPage = () => {
        if (!isId(courseId)) return <PreviewNotFound />
        if (!course) return <PreviewPending error={query.error} onRetry={query.refetch} />
        if (visitor && course.status !== 'published') return <NotPublic />
        return (
            <CourseView
                course={visitor ? asVisitor(course) : course}
                links={previewLinks(courseId, search)}
                showProgress={false}
            />
        )
    }

    return (
        <PreviewFrame editHref={`/admin/courses/${courseId}/edit`}>
            {renderPage()}
        </PreviewFrame>
    )
}
