import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CourseView } from '@/components/public/courses/CourseView'
import { LoadError } from '@/components/public/LoadError'
import { courseHref, publicLinks } from '@/lib/course-nav'
import { toDescription } from '@/lib/markdown/describe'
import { deferPlaceholder, PLACEHOLDER_SLUG } from '@/lib/placeholder'
import { getPublishedCourse } from '@/lib/public-courses'
import { decodeSlug } from '@/lib/slug'

/**
 * Real slugs render on first request and are then cached, so the build never
 * needs the backend.
 */
export const generateStaticParams = () => [{ slug: PLACEHOLDER_SLUG }]

// Render the whole course before flushing, as blog posts do.
export const instant = false

const readSlug = async (params: PageProps<'/courses/[slug]'>['params']) => {
    const { slug } = await params
    await deferPlaceholder(slug)
    return decodeSlug(slug)
}

/** Title, description, canonical URL and share tags of one course. */
export const generateMetadata = async ({
    params,
}: PageProps<'/courses/[slug]'>): Promise<Metadata> => {
    const slug = await readSlug(params)
    const course = await getPublishedCourse(slug)
    if (!course || course === 'error')
        return { title: 'Course not found', robots: { index: false } }

    const description = toDescription(course.description ?? '', course.excerpt)
    const url = courseHref(course.slug)
    return {
        title: course.title,
        description,
        alternates: { canonical: url },
        openGraph: { type: 'website', url, title: course.title, description },
        twitter: { card: 'summary_large_image', title: course.title, description },
    }
}

/** One course: description, outline and a link to the first lesson. */
const CoursePage = async ({ params }: PageProps<'/courses/[slug]'>) => {
    const slug = await readSlug(params)
    const course = await getPublishedCourse(slug)
    if (course === null) notFound()
    if (course === 'error')
        return (
            <LoadError message="Couldn't load this course right now. Please try again later." />
        )

    return <CourseView course={course} links={publicLinks(course.slug)} showProgress />
}

export default CoursePage
