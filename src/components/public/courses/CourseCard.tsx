import Link from 'next/link'
import { courseHref } from '@/lib/course-nav'
import type { CourseSummary } from '@/types/course'

const statsLabel = ({ lessonCount, totalMinutes }: CourseSummary) => {
    if (lessonCount === 0) return 'Lessons coming soon'
    return `${lessonCount} ${lessonCount === 1 ? 'lesson' : 'lessons'} · ${totalMinutes} min`
}

/** One course in the list: cover, title, excerpt, lesson count and total minutes. */
export const CourseCard = ({ course }: { course: CourseSummary }) => (
    <article className="relative overflow-hidden rounded-lg border border-neutral-200 hover:border-neutral-400">
        {course.coverImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- covers can be on any host
            <img
                src={course.coverImageUrl}
                alt=""
                loading="lazy"
                className="aspect-video w-full object-cover"
            />
        )}
        <div className="p-4">
            <h2 className="text-xl font-semibold break-words">
                {/* The stretched pseudo-element makes the whole card clickable. */}
                <Link
                    href={courseHref(course.slug)}
                    className="after:absolute after:inset-0"
                >
                    {course.title}
                </Link>
            </h2>
            {course.excerpt && (
                <p className="mt-2 text-neutral-700 break-words">{course.excerpt}</p>
            )}
            <p className="mt-3 text-sm text-neutral-500">{statsLabel(course)}</p>
        </div>
    </article>
)
