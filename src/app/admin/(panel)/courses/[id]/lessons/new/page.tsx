import type { Metadata } from 'next'
import { NewLesson } from '@/components/admin/courses/LessonEditor'

export const metadata: Metadata = { title: 'New lesson' }

/** Form for a new lesson in the section named by `?section=`. */
const NewLessonPage = async ({
    params,
    searchParams,
}: PageProps<'/admin/courses/[id]/lessons/new'>) => {
    const { id } = await params
    const { section } = await searchParams
    return <NewLesson courseId={Number(id)} sectionId={Number(section)} />
}

export default NewLessonPage
