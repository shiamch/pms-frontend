import type { Metadata } from 'next'
import { CoursePreview } from '@/components/admin/courses/preview/CoursePreview'

export const metadata: Metadata = { title: 'Course preview' }

/** Preview of a course, outside the admin menu. */
const CoursePreviewPage = async ({
    params,
}: PageProps<'/admin/courses/[id]/preview'>) => {
    const { id } = await params
    return <CoursePreview courseId={Number(id)} />
}

export default CoursePreviewPage
