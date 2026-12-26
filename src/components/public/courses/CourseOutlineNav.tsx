import Link from 'next/link'
import { lessonHref } from '@/lib/course-nav'
import type { CourseDetail, OutlineLesson } from '@/types/course'
import { LessonCheck } from './CourseProgress'

const LessonLink = ({
    courseSlug,
    lesson,
    current,
}: {
    courseSlug: string
    lesson: OutlineLesson
    current: boolean
}) => (
    <Link
        href={lessonHref(courseSlug, lesson.slug)}
        aria-current={current ? 'page' : undefined}
        className="flex items-baseline justify-between gap-3 rounded-lg px-3 py-2 hover:bg-neutral-100 aria-[current=page]:bg-neutral-900 aria-[current=page]:text-white"
    >
        <span className="min-w-0 break-words">{lesson.title}</span>
        <span className="flex shrink-0 items-baseline gap-2 text-xs">
            <LessonCheck courseSlug={courseSlug} lessonId={lesson.id} />
            <span className="opacity-60">{lesson.readingMinutes} min</span>
        </span>
    </Link>
)

/** The sections and lessons of a course, with the current lesson marked. */
export const CourseOutlineNav = ({
    course,
    currentSlug,
}: {
    course: CourseDetail
    currentSlug?: string
}) => (
    <nav aria-label="Course outline" className="space-y-5 text-sm">
        {course.sections.map((section) => (
            <div key={section.id}>
                <p className="mb-1 px-3 font-semibold break-words">{section.title}</p>
                <ul>
                    {section.lessons.map((lesson) => (
                        <li key={lesson.id}>
                            <LessonLink
                                courseSlug={course.slug}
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
