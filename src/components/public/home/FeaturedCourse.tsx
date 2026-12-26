import Link from 'next/link'
import { courseHref, flattenLessons, publicLinks } from '@/lib/course-nav'
import type { CourseDetail } from '@/types/course'
import { CourseCover } from '../courses/CourseCover'
import { LessonRow } from '../courses/LessonRow'
import { StartButton } from '../courses/StartButton'
import { textLink } from '../styles'

/** Longer courses show the start of their outline here. */
const MAX_LESSONS = 6

/** The only course of the site, wide, with its lessons ready to open. */
export const FeaturedCourse = ({ course }: { course: CourseDetail }) => {
    const links = publicLinks(course.slug)
    const lessons = flattenLessons(course)
    const rows = course.sections
        .flatMap((section) => section.lessons.map((lesson) => ({ lesson, section })))
        .slice(0, MAX_LESSONS)
    return (
        <article className="overflow-hidden rounded-[14px] border border-line lg:grid lg:grid-cols-[2fr_3fr]">
            <CourseCover
                title={course.title}
                coverImageUrl={course.coverImageUrl}
                className="aspect-video w-full lg:aspect-auto lg:h-full"
            />
            <div className="min-w-0 p-6 lg:p-8">
                <h3 className="text-[1.625rem] leading-snug font-bold break-words">
                    <Link href={courseHref(course.slug)} className="hover:text-brand">
                        {course.title}
                    </Link>
                </h3>
                {course.excerpt && (
                    <p className="mt-1 break-words text-muted">{course.excerpt}</p>
                )}
                <ol className="my-4 divide-y divide-line">
                    {rows.map(({ lesson, section }, index) => (
                        <li key={lesson.id}>
                            <LessonRow
                                href={links.lesson(lesson)}
                                lesson={lesson}
                                number={index + 1}
                                progressOf={course.slug}
                                note={section.title}
                            />
                        </li>
                    ))}
                </ol>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <StartButton
                        courseSlug={course.slug}
                        lessons={lessons.map((lesson) => ({
                            id: lesson.id,
                            title: lesson.title,
                            href: links.lesson(lesson),
                        }))}
                        showProgress
                    />
                    {lessons.length > rows.length && (
                        <Link href={links.course} className={textLink}>
                            সব lesson দেখুন
                        </Link>
                    )}
                </div>
            </div>
        </article>
    )
}
