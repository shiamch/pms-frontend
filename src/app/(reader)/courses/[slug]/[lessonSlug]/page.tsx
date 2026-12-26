import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CompleteButton } from '@/components/public/courses/CompleteButton'
import { CourseOutlineNav } from '@/components/public/courses/CourseOutlineNav'
import { LessonPager } from '@/components/public/courses/LessonPager'
import { LessonVideo } from '@/components/public/courses/LessonVideo'
import { OutlineDrawer } from '@/components/public/courses/OutlineDrawer'
import { LoadError } from '@/components/public/LoadError'
import { courseHref, lessonHref } from '@/lib/course-nav'
import { formatDate } from '@/lib/format-date'
import { Markdown } from '@/lib/markdown/Markdown'
import { toDescription } from '@/lib/markdown/describe'
import { deferPlaceholder, PLACEHOLDER_SLUG } from '@/lib/placeholder'
import { getPublishedCourse, getPublishedLesson } from '@/lib/public-courses'
import { decodeSlug } from '@/lib/slug'
import type { PublicLesson } from '@/types/course'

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
        return { title: 'Lesson not found', robots: { index: false } }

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

const LessonArticle = ({ lesson }: { lesson: PublicLesson }) => (
    <article>
        <header className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">
                {lesson.title}
            </h1>
            <p className="mt-2 text-neutral-500">
                {lesson.readingMinutes} min read · Updated{' '}
                <time dateTime={lesson.updatedAt}>{formatDate(lesson.updatedAt)}</time>
            </p>
        </header>
        <LessonVideo videoId={lesson.youtubeVideoId} title={lesson.title} />
        <Markdown content={lesson.content} />
    </article>
)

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
            <LoadError message="Couldn't load this lesson right now. Please try again later." />
        )

    const outline = <CourseOutlineNav course={course} currentSlug={lesson.slug} />
    return (
        <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
            <aside className="hidden lg:sticky lg:top-4 lg:block lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto">
                <Link
                    href={courseHref(course.slug)}
                    className="mb-4 block px-3 font-semibold break-words hover:underline"
                >
                    {course.title}
                </Link>
                {outline}
            </aside>
            <div className="min-w-0 max-w-3xl">
                <OutlineDrawer>
                    <Link
                        href={courseHref(course.slug)}
                        className="mb-4 block px-3 font-semibold break-words hover:underline"
                    >
                        {course.title}
                    </Link>
                    {outline}
                </OutlineDrawer>
                <LessonArticle lesson={lesson} />
                <CompleteButton
                    courseSlug={course.slug}
                    lessonSlug={lesson.slug}
                    lessonId={lesson.id}
                />
                <LessonPager course={course} currentSlug={lesson.slug} />
            </div>
        </div>
    )
}

export default LessonPage
