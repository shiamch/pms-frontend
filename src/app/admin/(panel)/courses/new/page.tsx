import type { Metadata } from 'next'
import { CourseForm } from '@/components/admin/courses/CourseForm'

export const metadata: Metadata = { title: 'New course' }

/** Form for a new course. */
const NewCoursePage = () => (
    <>
        <h1 className="mb-4 text-2xl font-semibold">New course</h1>
        <CourseForm />
    </>
)

export default NewCoursePage
