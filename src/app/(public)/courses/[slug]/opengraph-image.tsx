import { ImageResponse } from 'next/og'
import { OgCard, ogSize } from '@/lib/og/OgCard'
import { getPublishedCourse } from '@/lib/public-courses'
import { decodeSlug } from '@/lib/slug'

export const alt = 'Course'
export const size = ogSize
export const contentType = 'image/png'

/** Share image for one course. Falls back to the site card if it can't be loaded. */
const Image = async ({ params }: { params: Promise<{ slug: string }> }) => {
    const slug = decodeSlug((await params).slug)
    const course = await getPublishedCourse(slug)
    const title = course && course !== 'error' ? course.title : undefined
    return new ImageResponse(<OgCard title={title} />, size)
}

export default Image
