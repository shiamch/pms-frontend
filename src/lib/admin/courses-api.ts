import type { Paginated } from '@/types/blog'
import type {
    CourseDetail,
    CourseSummary,
    LessonDetail,
    OutlineSection,
    PublishStatus,
} from '@/types/course'
import { api } from './http'

export interface CourseInput {
    title: string
    slug?: string
    excerpt?: string | null
    description?: string | null
    coverImageUrl?: string | null
    status?: PublishStatus
}

export interface LessonInput {
    title: string
    content: string
    slug?: string
    youtubeUrl?: string | null
    status?: PublishStatus
}

/** Sent with a change, so it is refused if the item changed in the meantime. */
export interface ExpectedVersion {
    /** `updatedAt` of the version the edits are based on. */
    expectedUpdatedAt?: string
}

export interface ListCoursesParams {
    currentPage: number
    perPage: number
    q?: string
    status?: PublishStatus
}

/** Lists every course (any status) for the admin. */
export const listCourses = (params: ListCoursesParams) =>
    api
        .get<Paginated<CourseSummary>>('/admin/courses', { params })
        .then((res) => res.data)

/** Gets one course with its full outline. */
export const getCourse = (id: number) =>
    api.get<CourseDetail>(`/admin/courses/${id}`).then((res) => res.data)

/** Creates a course. */
export const createCourse = (body: CourseInput) =>
    api.post<CourseDetail>('/admin/courses', body).then((res) => res.data)

/** Updates only the given fields of a course. */
export const updateCourse = (id: number, body: Partial<CourseInput> & ExpectedVersion) =>
    api.patch<CourseDetail>(`/admin/courses/${id}`, body).then((res) => res.data)

/** Deletes a course with its sections and lessons. */
export const deleteCourse = (id: number) =>
    api.delete(`/admin/courses/${id}`).then(() => undefined)

/** Adds an empty section at the end of a course. */
export const addSection = (courseId: number, title: string) =>
    api
        .post<OutlineSection>(`/admin/courses/${courseId}/sections`, { title })
        .then((res) => res.data)

/** Renames a section. */
export const renameSection = (id: number, title: string) =>
    api
        .patch<OutlineSection>(`/admin/course-sections/${id}`, { title })
        .then((res) => res.data)

/** Deletes a section with its lessons. */
export const deleteSection = (id: number) =>
    api.delete(`/admin/course-sections/${id}`).then(() => undefined)

/** Saves the order of sections and lessons, including moves between sections. */
export const saveOutline = (courseId: number, sections: OutlineSection[]) => {
    const body = {
        sections: sections.map(({ id, lessons }) => ({
            id,
            lessonIds: lessons.map((lesson) => lesson.id),
        })),
    }
    return api
        .put<CourseDetail>(`/admin/courses/${courseId}/outline`, body)
        .then((res) => res.data)
}

/** Gets one lesson with its content. */
export const getLesson = (id: number) =>
    api.get<LessonDetail>(`/admin/lessons/${id}`).then((res) => res.data)

/** Creates a lesson at the end of a section. */
export const createLesson = (sectionId: number, body: LessonInput) =>
    api
        .post<LessonDetail>(`/admin/course-sections/${sectionId}/lessons`, body)
        .then((res) => res.data)

/** Updates only the given fields of a lesson. */
export const updateLesson = (id: number, body: Partial<LessonInput> & ExpectedVersion) =>
    api.patch<LessonDetail>(`/admin/lessons/${id}`, body).then((res) => res.data)

/** Deletes a lesson. */
export const deleteLesson = (id: number) =>
    api.delete(`/admin/lessons/${id}`).then(() => undefined)
