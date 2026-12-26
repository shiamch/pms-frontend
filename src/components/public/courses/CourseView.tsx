import Link from 'next/link'
import { flattenLessons, type CourseLinks } from '@/lib/course-nav'
import { Markdown } from '@/lib/markdown/Markdown'
import type { CourseDetail } from '@/types/course'
import { CourseOutlineNav } from './CourseOutlineNav'
import { CourseProgress } from './CourseProgress'

interface CourseViewProps {
    course: CourseDetail
    links: CourseLinks
    showProgress: boolean
}

const Lessons = ({ course, links, showProgress }: CourseViewProps) => {
    const lessons = flattenLessons(course)
    const [first] = lessons
    if (!first) return <p className="text-neutral-600">Lessons coming soon</p>
    return (
        <>
            <Link
                href={links.lesson(first)}
                className="mb-8 inline-block rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700"
            >
                Start reading
            </Link>
            {showProgress && (
                <CourseProgress
                    courseSlug={course.slug}
                    lessonIds={lessons.map((lesson) => lesson.id)}
                />
            )}
            <CourseOutlineNav course={course} links={links} showProgress={showProgress} />
        </>
    )
}

/**
 * One course: description, outline and a link to the first lesson. Shared by the
 * public page and the admin preview.
 */
export const CourseView = (props: CourseViewProps) => {
    const { title, description } = props.course
    return (
        <article>
            <header className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">
                    {title}
                </h1>
            </header>
            {description && (
                <div className="mb-8">
                    <Markdown content={description} />
                </div>
            )}
            <Lessons {...props} />
        </article>
    )
}
