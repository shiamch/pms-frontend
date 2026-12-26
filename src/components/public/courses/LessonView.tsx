import Link from 'next/link'
import type { ReactNode } from 'react'
import type { CourseLinks } from '@/lib/course-nav'
import { formatDate } from '@/lib/format-date'
import { Markdown } from '@/lib/markdown/Markdown'
import type { CourseDetail, PublicLesson } from '@/types/course'
import { CourseOutlineNav } from './CourseOutlineNav'
import { LessonPager } from './LessonPager'
import { LessonVideo } from './LessonVideo'
import { OutlineDrawer } from './OutlineDrawer'

const LessonArticle = ({ lesson }: { lesson: PublicLesson }) => (
    <article>
        <header className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">
                {lesson.title}
            </h1>
            <p className="mt-2 text-neutral-500">
                {lesson.readingMinutes} min read · Updated{' '}
                <time dateTime={lesson.updatedAt}>{formatDate(lesson.updatedAt)}</time>
            </p>
        </header>
        <LessonVideo videoId={lesson.youtubeVideoId} title={lesson.title} />
        <Markdown content={lesson.content} />
    </article>
)

/**
 * One lesson beside the course outline, with previous / next links. Shared by the
 * public page and the admin preview; `action` is the button under the lesson.
 */
export const LessonView = ({
    course,
    lesson,
    links,
    showProgress,
    action,
}: {
    course: CourseDetail
    lesson: PublicLesson
    links: CourseLinks
    showProgress: boolean
    action: ReactNode
}) => {
    const outline = (
        <>
            <Link
                href={links.course}
                className="mb-4 block px-3 font-semibold break-words hover:underline"
            >
                {course.title}
            </Link>
            <CourseOutlineNav
                course={course}
                currentSlug={lesson.slug}
                links={links}
                showProgress={showProgress}
            />
        </>
    )
    return (
        <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
            <aside className="hidden lg:sticky lg:top-4 lg:block lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto">
                {outline}
            </aside>
            <div className="min-w-0 max-w-3xl">
                <OutlineDrawer>{outline}</OutlineDrawer>
                <LessonArticle lesson={lesson} />
                {action}
                <LessonPager course={course} currentSlug={lesson.slug} links={links} />
            </div>
        </div>
    )
}
