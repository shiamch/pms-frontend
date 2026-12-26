import type { LessonInput } from '@/lib/admin/courses-api'
import type { LessonDetail, PublishStatus } from '@/types/course'

export interface LessonFormValues {
    title: string
    slug: string
    youtubeUrl: string
    status: PublishStatus
    content: string
}

/** The backend stores only the video id, so the form shows it as a short URL. */
const videoUrl = (videoId: string | null | undefined) =>
    videoId ? `https://youtu.be/${videoId}` : ''

/** Form values for a new lesson or an existing one. */
export const toLessonFormValues = (lesson?: LessonDetail): LessonFormValues => ({
    title: lesson?.title ?? '',
    slug: lesson?.slug ?? '',
    youtubeUrl: videoUrl(lesson?.youtubeVideoId),
    status: lesson?.status ?? 'draft',
    content: lesson?.content ?? '',
})

const normalize = (values: LessonFormValues) => ({
    title: values.title.trim(),
    slug: values.slug.trim().toLowerCase(),
    youtubeUrl: values.youtubeUrl.trim() || null,
    status: values.status,
    content: values.content,
})

/** True when a lesson has neither text nor a video. */
export const isBlankLesson = ({ content, youtubeUrl }: LessonFormValues) =>
    !content.trim() && !youtubeUrl.trim()

/** Request body for creating a lesson. A blank slug lets the backend build one. */
export const toLessonCreateBody = (values: LessonFormValues): LessonInput => {
    const { slug, ...rest } = normalize(values)
    return slug ? { ...rest, slug } : rest
}

/** Only the fields that differ from the saved lesson, for PATCH. */
export const toLessonUpdateBody = (
    values: LessonFormValues,
    saved: LessonDetail,
): Partial<LessonInput> => {
    const next = normalize(values)
    const body: Partial<LessonInput> = {}
    if (next.title !== saved.title) body.title = next.title
    if (next.content !== saved.content) body.content = next.content
    if (next.youtubeUrl !== (videoUrl(saved.youtubeVideoId) || null)) {
        body.youtubeUrl = next.youtubeUrl
    }
    if (next.status !== saved.status) body.status = next.status
    if (next.slug && next.slug !== saved.slug) body.slug = next.slug
    return body
}
