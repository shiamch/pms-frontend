import type { Metadata } from 'next'
import { CourseEditor } from '@/components/admin/courses/CourseEditor'

export const metadata: Metadata = { title: 'Edit course' }

/** Editor of one course: details and outline. */
const EditCoursePage = async ({ params }: PageProps<'/admin/courses/[id]/edit'>) => {
    const { id } = await params
    return <CourseEditor id={Number(id)} />
}

export default EditCoursePage
