import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CourseOutlineNav } from '@/components/public/courses/CourseOutlineNav'
import { CourseProgress } from '@/components/public/courses/CourseProgress'
import { LoadError } from '@/components/public/LoadError'
import { courseHref, flattenLessons, lessonHref } from '@/lib/course-nav'
import { Markdown } from '@/lib/markdown/Markdown'
import { toDescription } from '@/lib/markdown/describe'
import { deferPlaceholder, PLACEHOLDER_SLUG } from '@/lib/placeholder'
import { getPublishedCourse } from '@/lib/public-courses'
import { decodeSlug } from '@/lib/slug'
import type { CourseDetail } from '@/types/course'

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

const Lessons = ({ course }: { course: CourseDetail }) => {
    const lessons = flattenLessons(course)
    const [first] = lessons
    if (!first) return <p className="text-neutral-600">Lessons coming soon</p>
    return (
        <>
            <Link
                href={lessonHref(course.slug, first.slug)}
                className="mb-8 inline-block rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700"
            >
                Start reading
            </Link>
            <CourseProgress
                courseSlug={course.slug}
                lessonIds={lessons.map((lesson) => lesson.id)}
            />
            <CourseOutlineNav course={course} />
        </>
    )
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

    return (
        <article>
            <header className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">
                    {course.title}
                </h1>
            </header>
            {course.description && (
                <div className="mb-8">
                    <Markdown content={course.description} />
                </div>
            )}
            <Lessons course={course} />
        </article>
    )
}

export default CoursePage
