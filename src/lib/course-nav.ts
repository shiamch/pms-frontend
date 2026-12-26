import type { CourseDetail, OutlineLesson } from '@/types/course'

/** Path of a course page, from its decoded slug. */
export const courseHref = (courseSlug: string) =>
    `/courses/${encodeURIComponent(courseSlug)}`

/** Path of a lesson page, from decoded slugs. */
export const lessonHref = (courseSlug: string, lessonSlug: string) =>
    `${courseHref(courseSlug)}/${encodeURIComponent(lessonSlug)}`

/** Where the course pages link to. The admin preview uses its own pages. */
export interface CourseLinks {
    course: string
    lesson: (lesson: OutlineLesson) => string
}

/** Links to the public pages of a course. */
export const publicLinks = (courseSlug: string): CourseLinks => ({
    course: courseHref(courseSlug),
    lesson: (lesson) => lessonHref(courseSlug, lesson.slug),
})

/** The course as visitors see it: published lessons, and sections that have some. */
export const asVisitor = (course: CourseDetail): CourseDetail => ({
    ...course,
    sections: course.sections
        .map((section) => ({
            ...section,
            lessons: section.lessons.filter(({ status }) => status === 'published'),
        }))
        .filter((section) => section.lessons.length > 0),
})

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

/** A lesson to link to. Plain text, so it can go to a client component. */
export interface LessonLink {
    title: string
    href: string
}

/** Where a reader can go from one lesson. */
export interface LessonNav {
    previous: LessonLink | null
    next: LessonLink | null
    courseHref: string
}

/** The links under a lesson. */
export const lessonNav = (
    course: CourseDetail,
    lessonSlug: string,
    links: CourseLinks,
): LessonNav => {
    const toLink = (lesson: OutlineLesson | null) =>
        lesson && { title: lesson.title, href: links.lesson(lesson) }
    const { previous, next } = neighbours(course, lessonSlug)
    return { previous: toLink(previous), next: toLink(next), courseHref: links.course }
}

/**
 * The lesson to open for someone who completed some: the first one that is left,
 * or the first of all when none is. Null for a course without lessons.
 */
export const resumeAt = <T extends { id: number }>(
    lessons: T[],
    completed: Set<number>,
): { lesson: T; state: 'start' | 'resume' | 'again' } | null => {
    const [first] = lessons
    if (!first) return null
    if (!lessons.some(({ id }) => completed.has(id)))
        return { lesson: first, state: 'start' }
    const left = lessons.find(({ id }) => !completed.has(id))
    return left ? { lesson: left, state: 'resume' } : { lesson: first, state: 'again' }
}
