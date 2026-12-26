import type { Metadata } from 'next'
import { LessonPreview } from '@/components/admin/courses/preview/LessonPreview'

export const metadata: Metadata = { title: 'Lesson preview' }

/** Preview of a lesson, outside the admin menu. */
const LessonPreviewPage = async ({
    params,
}: PageProps<'/admin/courses/[id]/preview/[lessonId]'>) => {
    const { id, lessonId } = await params
    return <LessonPreview courseId={Number(id)} lessonId={Number(lessonId)} />
}

export default LessonPreviewPage
