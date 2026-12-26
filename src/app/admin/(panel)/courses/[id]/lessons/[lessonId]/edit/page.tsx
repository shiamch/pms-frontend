import type { Metadata } from 'next'
import { EditLesson } from '@/components/admin/courses/LessonEditor'

export const metadata: Metadata = { title: 'Edit lesson' }

/** Editor of one lesson. */
const EditLessonPage = async ({
    params,
}: PageProps<'/admin/courses/[id]/lessons/[lessonId]/edit'>) => {
    const { id, lessonId } = await params
    return <EditLesson courseId={Number(id)} lessonId={Number(lessonId)} />
}

export default EditLessonPage
