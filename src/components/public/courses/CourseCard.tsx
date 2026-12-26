import Link from 'next/link'
import { courseHref } from '@/lib/course-nav'
import { courseStats } from '@/lib/course-stats'
import type { CourseSummary } from '@/types/course'
import { CourseCover } from './CourseCover'

/** One course in a grid: cover, title, excerpt, lesson count and total minutes. */
export const CourseCard = ({
    course,
    heading: Heading = 'h2',
}: {
    course: CourseSummary
    heading?: 'h2' | 'h3'
}) => (
    <article className="relative flex flex-col overflow-hidden rounded-[14px] border border-line bg-white hover:border-brand">
        <CourseCover
            title={course.title}
            coverImageUrl={course.coverImageUrl}
            className="aspect-video w-full"
        />
        <div className="flex flex-1 flex-col gap-1 p-5">
            <Heading className="text-[1.375rem] leading-snug font-bold break-words">
                {/* The stretched pseudo-element makes the whole card clickable. */}
                <Link
                    href={courseHref(course.slug)}
                    className="after:absolute after:inset-0"
                >
                    {course.title}
                </Link>
            </Heading>
            {course.excerpt && <p className="break-words text-muted">{course.excerpt}</p>}
            <p className="mt-auto pt-3 text-base font-medium">{courseStats(course)}</p>
        </div>
    </article>
)

/** Course cards side by side, one below the other on a phone. */
export const CourseGrid = ({
    courses,
    heading,
}: {
    courses: CourseSummary[]
    heading?: 'h2' | 'h3'
}) => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
            <CourseCard key={course.id} course={course} heading={heading} />
        ))}
    </div>
)
