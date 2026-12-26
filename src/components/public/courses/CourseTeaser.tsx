import Link from 'next/link'
import { courseHref } from '@/lib/course-nav'
import { courseStats } from '@/lib/course-stats'
import { listPublishedCourses } from '@/lib/public-courses'
import { CourseCover } from './CourseCover'

/** The newest course, for the end of a post. Nothing when there is none. */
export const CourseTeaser = async () => {
    const result = await listPublishedCourses({})
    const course = result?.data[0]
    if (!course) return null
    return (
        <Link
            href={courseHref(course.slug)}
            className="mt-14 grid overflow-hidden rounded-[14px] border border-line hover:border-brand sm:grid-cols-[1fr_3fr]"
        >
            <CourseCover
                title={course.title}
                coverImageUrl={course.coverImageUrl}
                className="h-32 w-full sm:h-full"
            />
            <span className="flex min-w-0 flex-col gap-1 px-6 py-5">
                <span className="text-base text-muted">একদম শুরু থেকে শিখতে চাইলে</span>
                <span className="text-[1.375rem] leading-snug font-bold break-words">
                    {course.title}
                </span>
                <span className="text-base font-medium">{courseStats(course)}</span>
            </span>
        </Link>
    )
}
