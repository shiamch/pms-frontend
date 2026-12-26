import { NotFoundMessage } from '@/components/public/NotFoundMessage'

/** Shown for an unknown or unpublished lesson. */
const LessonNotFound = () => (
    <NotFoundMessage
        title="Lesson-টা পাওয়া যায়নি"
        href="/courses"
        back="সব course দেখুন"
    />
)

export default LessonNotFound
