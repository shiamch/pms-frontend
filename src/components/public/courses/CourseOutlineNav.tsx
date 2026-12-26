import Link from 'next/link'
import { bnNumber } from '@/lib/bangla'
import type { CourseLinks } from '@/lib/course-nav'
import type { CourseDetail, OutlineLesson } from '@/types/course'
import { LessonCheck } from './CourseProgress'

const OutlineLink = ({
    href,
    lesson,
    current,
    progressOf,
}: {
    href: string
    lesson: OutlineLesson
    current: boolean
    progressOf?: string
}) => (
    <Link
        href={href}
        aria-current={current ? 'page' : undefined}
        className="flex min-h-11 items-center gap-2.5 rounded-[9px] px-3 py-1.5 leading-snug hover:bg-tint aria-[current=page]:bg-brand-soft aria-[current=page]:font-semibold aria-[current=page]:text-brand-dark"
    >
        <span className="min-w-0 flex-1 break-words">{lesson.title}</span>
        {progressOf && <LessonCheck courseSlug={progressOf} lessonId={lesson.id} />}
        <span className="shrink-0 text-sm font-normal text-muted">
            {bnNumber(lesson.readingMinutes)} মি.
        </span>
    </Link>
)

/**
 * The sections and lessons of a course, with the current lesson marked. With
 * `showProgress`, also the lessons the signed-in student completed.
 */
export const CourseOutlineNav = ({
    course,
    currentSlug,
    links,
    showProgress,
}: {
    course: CourseDetail
    currentSlug?: string
    links: CourseLinks
    showProgress: boolean
}) => (
    <nav aria-label="সব lesson" className="space-y-4">
        {course.sections.map((section) => (
            <div key={section.id}>
                <p className="mb-1 px-3 text-[0.9375rem] font-semibold break-words text-muted">
                    {section.title}
                </p>
                <ul>
                    {section.lessons.map((lesson) => (
                        <li key={lesson.id}>
                            <OutlineLink
                                href={links.lesson(lesson)}
                                progressOf={showProgress ? course.slug : undefined}
                                lesson={lesson}
                                current={lesson.slug === currentSlug}
                            />
                        </li>
                    ))}
                </ul>
            </div>
        ))}
    </nav>
)
