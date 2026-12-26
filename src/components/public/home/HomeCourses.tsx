import Link from 'next/link'
import type { Paginated } from '@/types/blog'
import type { CourseDetail, CourseSummary } from '@/types/course'
import { CourseGrid } from '../courses/CourseCard'
import { LoadError } from '../LoadError'
import { secondaryButton } from '../styles'
import { FeaturedCourse } from './FeaturedCourse'

const MAX_COURSES = 6

/** The newest courses. A site with a single course shows its lessons right here. */
export const HomeCourses = ({
    result,
    featured,
}: {
    /** Null when the backend could not be reached. */
    result: Paginated<CourseSummary> | null
    /** The only course with its lessons, if it is the only one and could be loaded. */
    featured: CourseDetail | null
}) => {
    if (!result)
        return (
            <LoadError message="Course-গুলো এখন আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" />
        )
    if (result.data.length === 0) return <p>এখনো কোনো course নেই।</p>
    if (featured && featured.sections.length > 0)
        return <FeaturedCourse course={featured} />
    return (
        <>
            <CourseGrid courses={result.data.slice(0, MAX_COURSES)} heading="h3" />
            {result.total > MAX_COURSES && (
                <Link href="/courses" className={`${secondaryButton} mt-8`}>
                    সব course দেখুন
                </Link>
            )}
        </>
    )
}
