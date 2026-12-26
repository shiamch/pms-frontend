import type { CourseLinks } from '@/lib/course-nav'

/** Path of the preview of a course, or of one of its lessons. */
export const previewHref = (courseId: number, lessonId?: number) =>
    `/admin/courses/${courseId}/preview${lessonId === undefined ? '' : `/${lessonId}`}`

/** Links that stay inside the preview; `search` keeps the chosen view. */
export const previewLinks = (courseId: number, search: string): CourseLinks => ({
    course: `${previewHref(courseId)}${search}`,
    lesson: ({ id }) => `${previewHref(courseId, id)}${search}`,
})
