import { NotFoundMessage } from '@/components/public/NotFoundMessage'

/** Shown for an unknown or unpublished course. */
const CourseNotFound = () => (
    <NotFoundMessage
        title="Course-টা পাওয়া যায়নি"
        href="/courses"
        back="সব course দেখুন"
    />
)

export default CourseNotFound
