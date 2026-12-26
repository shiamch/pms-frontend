import type { CourseInput } from '@/lib/admin/courses-api'
import type { CourseDetail, PublishStatus } from '@/types/course'

export interface CourseFormValues {
    title: string
    slug: string
    excerpt: string
    description: string
    coverImageUrl: string
    status: PublishStatus
}

/** Form values for a new course or an existing one. */
export const toCourseFormValues = (course?: CourseDetail): CourseFormValues => ({
    title: course?.title ?? '',
    slug: course?.slug ?? '',
    excerpt: course?.excerpt ?? '',
    description: course?.description ?? '',
    coverImageUrl: course?.coverImageUrl ?? '',
    status: course?.status ?? 'draft',
})

const normalize = (values: CourseFormValues) => ({
    title: values.title.trim(),
    slug: values.slug.trim().toLowerCase(),
    excerpt: values.excerpt.trim() || null,
    description: values.description.trim() ? values.description : null,
    coverImageUrl: values.coverImageUrl.trim() || null,
    status: values.status,
})

/** Request body for creating a course. A blank slug lets the backend build one. */
export const toCourseCreateBody = (values: CourseFormValues): CourseInput => {
    const { slug, ...rest } = normalize(values)
    return slug ? { ...rest, slug } : rest
}

/** Only the fields that differ from the saved course, for PATCH. */
export const toCourseUpdateBody = (
    values: CourseFormValues,
    saved: CourseDetail,
): Partial<CourseInput> => {
    const next = normalize(values)
    const body: Partial<CourseInput> = {}
    if (next.title !== saved.title) body.title = next.title
    if (next.excerpt !== saved.excerpt) body.excerpt = next.excerpt
    if (next.description !== saved.description) body.description = next.description
    if (next.coverImageUrl !== saved.coverImageUrl) {
        body.coverImageUrl = next.coverImageUrl
    }
    if (next.status !== saved.status) body.status = next.status
    if (next.slug && next.slug !== saved.slug) body.slug = next.slug
    return body
}
