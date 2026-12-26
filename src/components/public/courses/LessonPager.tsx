import Link from 'next/link'
import { neighbours, type CourseLinks } from '@/lib/course-nav'
import type { CourseDetail } from '@/types/course'

const linkClass =
    'block max-w-full rounded-lg border border-neutral-300 px-4 py-3 break-words hover:bg-neutral-100'

/** Previous / next lesson links under a lesson. */
export const LessonPager = ({
    course,
    currentSlug,
    links,
}: {
    course: CourseDetail
    currentSlug: string
    links: CourseLinks
}) => {
    const { previous, next } = neighbours(course, currentSlug)
    if (!previous && !next) return null
    return (
        <nav aria-label="Lessons" className="mt-10 grid gap-3 sm:grid-cols-2">
            {previous && (
                <Link href={links.lesson(previous)} className={linkClass}>
                    <span className="block text-xs text-neutral-500">← Previous</span>
                    {previous.title}
                </Link>
            )}
            {next && (
                <Link
                    href={links.lesson(next)}
                    className={`${linkClass} text-right sm:col-start-2`}
                >
                    <span className="block text-xs text-neutral-500">Next →</span>
                    {next.title}
                </Link>
            )}
        </nav>
    )
}
