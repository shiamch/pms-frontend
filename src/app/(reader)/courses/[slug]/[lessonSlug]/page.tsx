import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Container } from '@/components/public/Container'
import { LessonActions } from '@/components/public/courses/LessonActions'
import { LessonView } from '@/components/public/courses/LessonView'
import { LoadError } from '@/components/public/LoadError'
import { lessonHref, lessonNav, publicLinks } from '@/lib/course-nav'
import { toDescription } from '@/lib/markdown/describe'
import { deferPlaceholder, PLACEHOLDER_SLUG } from '@/lib/placeholder'
import { getPublishedCourse, getPublishedLesson } from '@/lib/public-courses'
import { decodeSlug } from '@/lib/slug'

/**
 * Real slugs render on first request and are then cached, so the build never
 * needs the backend.
 */
export const generateStaticParams = () => [
    { slug: PLACEHOLDER_SLUG, lessonSlug: PLACEHOLDER_SLUG },
]

// Render the whole lesson before flushing, as blog posts do.
export const instant = false

type Props = PageProps<'/courses/[slug]/[lessonSlug]'>

const readSlugs = async (params: Props['params']) => {
    const { slug, lessonSlug } = await params
    await deferPlaceholder(slug)
    return { courseSlug: decodeSlug(slug), lessonSlug: decodeSlug(lessonSlug) }
}

/** Title, description, canonical URL and share tags of one lesson. */
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const { courseSlug, lessonSlug } = await readSlugs(params)
    const lesson = await getPublishedLesson(courseSlug, lessonSlug)
    if (!lesson || lesson === 'error')
        return { title: 'Lesson পাওয়া যায়নি', robots: { index: false } }

    const description = toDescription(lesson.content, null)
    const url = lessonHref(courseSlug, lesson.slug)
    return {
        title: lesson.title,
        description,
        alternates: { canonical: url },
        openGraph: {
            type: 'article',
            url,
            title: lesson.title,
            description,
            publishedTime: lesson.publishedAt ?? undefined,
            modifiedTime: lesson.updatedAt,
        },
        twitter: { card: 'summary_large_image', title: lesson.title, description },
    }
}

/** One lesson beside the course outline, with previous / next links. */
const LessonPage = async ({ params }: Props) => {
    const { courseSlug, lessonSlug } = await readSlugs(params)
    const [course, lesson] = await Promise.all([
        getPublishedCourse(courseSlug),
        getPublishedLesson(courseSlug, lessonSlug),
    ])
    if (course === null || lesson === null) notFound()
    if (course === 'error' || lesson === 'error')
        return (
            <Container className="py-10">
                <LoadError message="Lesson-টা এখন আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" />
            </Container>
        )

    const links = publicLinks(course.slug)
    return (
        <LessonView
            course={course}
            lesson={lesson}
            links={links}
            showProgress
            action={
                <LessonActions
                    courseSlug={course.slug}
                    lessonSlug={lesson.slug}
                    lessonId={lesson.id}
                    nav={lessonNav(course, lesson.slug, links)}
                />
            }
        />
    )
}

export default LessonPage
