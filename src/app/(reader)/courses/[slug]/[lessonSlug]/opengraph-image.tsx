import { ImageResponse } from 'next/og'
import { OgCard, ogSize } from '@/lib/og/OgCard'
import { getPublishedLesson } from '@/lib/public-courses'
import { decodeSlug } from '@/lib/slug'

export const alt = 'Lesson'
export const size = ogSize
export const contentType = 'image/png'

/** Share image for one lesson. Falls back to the site card if it can't be loaded. */
const Image = async ({
    params,
}: {
    params: Promise<{ slug: string; lessonSlug: string }>
}) => {
    const { slug, lessonSlug } = await params
    const lesson = await getPublishedLesson(decodeSlug(slug), decodeSlug(lessonSlug))
    const title = lesson && lesson !== 'error' ? lesson.title : undefined
    return new ImageResponse(<OgCard title={title} />, size)
}

export default Image
