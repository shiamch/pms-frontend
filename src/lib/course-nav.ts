import type { CourseDetail, OutlineLesson } from '@/types/course'

/** Path of a course page, from its decoded slug. */
export const courseHref = (courseSlug: string) =>
    `/courses/${encodeURIComponent(courseSlug)}`

/** Path of a lesson page, from decoded slugs. */
export const lessonHref = (courseSlug: string, lessonSlug: string) =>
    `${courseHref(courseSlug)}/${encodeURIComponent(lessonSlug)}`

/** Every lesson of a course in reading order. */
export const flattenLessons = (course: CourseDetail): OutlineLesson[] =>
    course.sections.flatMap((section) => section.lessons)

/** The lessons before and after one lesson, across sections. */
export const neighbours = (
    course: CourseDetail,
    lessonSlug: string,
): { previous: OutlineLesson | null; next: OutlineLesson | null } => {
    const lessons = flattenLessons(course)
    const index = lessons.findIndex((lesson) => lesson.slug === lessonSlug)
    if (index === -1) return { previous: null, next: null }
    return { previous: lessons[index - 1] ?? null, next: lessons[index + 1] ?? null }
}
