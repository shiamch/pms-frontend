import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { CoursesList } from '@/components/admin/courses/CoursesList'

export const metadata: Metadata = { title: 'Courses' }

/** Admin list of courses. */
const CoursesPage = () => (
    <>
        <PageHeader page="courses" />
        <CoursesList />
    </>
)

export default CoursesPage
