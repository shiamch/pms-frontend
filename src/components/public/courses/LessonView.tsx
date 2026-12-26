import Link from 'next/link'
import type { ReactNode } from 'react'
import { bnDate, bnNumber } from '@/lib/bangla'
import { flattenLessons, type CourseLinks } from '@/lib/course-nav'
import { Markdown } from '@/lib/markdown/Markdown'
import type { CourseDetail, PublicLesson } from '@/types/course'
import { Container } from '../Container'
import { CourseOutlineNav } from './CourseOutlineNav'
import { CourseProgress } from './CourseProgress'
import { LessonVideo } from './LessonVideo'
import { OutlineDrawer } from './OutlineDrawer'

/** Section and number of a lesson, like "শুরু করা · Lesson ২". */
const placeOf = (course: CourseDetail, slug: string) => {
    const number = flattenLessons(course).findIndex((lesson) => lesson.slug === slug) + 1
    const section = course.sections.find(({ lessons }) =>
        lessons.some((lesson) => lesson.slug === slug),
    )
    return { number, sectionTitle: section?.title }
}

const LessonArticle = ({
    lesson,
    place: { number, sectionTitle },
}: {
    lesson: PublicLesson
    place: ReturnType<typeof placeOf>
}) => (
    <article>
        <header className="mb-7">
            {sectionTitle && (
                <p className="text-base break-words text-muted">
                    {sectionTitle} · Lesson {bnNumber(number)}
                </p>
            )}
            <h1 className="mt-1 text-[2.125rem] leading-tight font-bold break-words lg:text-[2.75rem] lg:leading-tight">
                {lesson.title}
            </h1>
            <p className="mt-1.5 text-base text-muted">
                {bnNumber(lesson.readingMinutes)} মিনিটের পড়া · হালনাগাদ{' '}
                <time dateTime={lesson.updatedAt}>{bnDate(lesson.updatedAt)}</time>
            </p>
        </header>
        <LessonVideo videoId={lesson.youtubeVideoId} title={lesson.title} />
        <Markdown content={lesson.content} />
    </article>
)

/**
 * One lesson beside the course outline. Shared by the public page and the admin
 * preview; `action` is what follows the text: the ways to go on.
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
    const lessons = flattenLessons(course)
    const place = placeOf(course, lesson.slug)
    const outline = (
        <>
            <Link
                href={links.course}
                className="block px-3 text-lg font-bold break-words hover:text-brand"
            >
                {course.title}
            </Link>
            {showProgress && (
                <CourseProgress
                    courseSlug={course.slug}
                    lessonIds={lessons.map(({ id }) => id)}
                    barOnly
                    className="mx-3 mt-3"
                />
            )}
            <div className="mt-4">
                <CourseOutlineNav
                    course={course}
                    currentSlug={lesson.slug}
                    links={links}
                    showProgress={showProgress}
                />
            </div>
        </>
    )
    return (
        <Container className="py-6 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14 lg:pt-8 lg:pb-18">
            <aside className="hidden lg:sticky lg:top-4 lg:-mx-1 lg:block lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto lg:p-1">
                {outline}
            </aside>
            <div className="max-w-[720px] min-w-0">
                <OutlineDrawer
                    title={course.title}
                    position={`${bnNumber(place.number)} / ${bnNumber(lessons.length)}`}
                >
                    {outline}
                </OutlineDrawer>
                <LessonArticle lesson={lesson} place={place} />
                {action}
            </div>
        </Container>
    )
}
