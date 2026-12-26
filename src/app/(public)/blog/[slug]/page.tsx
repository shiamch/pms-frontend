import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Container } from '@/components/public/Container'
import { CourseTeaser } from '@/components/public/courses/CourseTeaser'
import { Icon } from '@/components/public/Icon'
import { LoadError } from '@/components/public/LoadError'
import { backLink } from '@/components/public/styles'
import { bnDate } from '@/lib/bangla'
import { Markdown } from '@/lib/markdown/Markdown'
import { toDescription } from '@/lib/markdown/describe'
import { getPublishedPost } from '@/lib/public-api'

// Cache Components needs at least one param at build time. Real slugs render
// on first request and are then cached, so the build never calls the backend.
export const generateStaticParams = () => [{ slug: '__placeholder__' }]

// Render the whole post before flushing, so crawlers get the full article at once.
// Missing posts still answer 200 with a noindex meta (Cache Components streams the
// shell first), which keeps them out of search results.
export const instant = false

export const generateMetadata = async ({
    params,
}: PageProps<'/blog/[slug]'>): Promise<Metadata> => {
    const { slug } = await params
    const post = await getPublishedPost(slug)
    if (!post || post === 'error')
        return { title: 'লেখা পাওয়া যায়নি', robots: { index: false } }

    const description = toDescription(post.content, post.excerpt)
    const url = `/blog/${post.slug}`
    return {
        title: post.title,
        description,
        alternates: { canonical: url },
        openGraph: {
            type: 'article',
            url,
            title: post.title,
            description,
            publishedTime: post.publishedAt ?? undefined,
            modifiedTime: post.updatedAt,
        },
        twitter: { card: 'summary_large_image', title: post.title, description },
    }
}

const PostPage = async ({ params }: PageProps<'/blog/[slug]'>) => {
    const { slug } = await params
    const post = await getPublishedPost(slug)
    if (post === null) notFound()
    if (post === 'error')
        return (
            <Container className="py-10">
                <LoadError message="লেখাটা এখন আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" />
            </Container>
        )

    return (
        <Container size="reading" className="pt-6 pb-20 lg:pt-10">
            <article>
                <Link href="/blog" className={backLink}>
                    <Icon name="back" className="size-4.5" />
                    সব লেখা
                </Link>
                <header className="mt-1 mb-8">
                    <h1 className="text-[2.125rem] leading-tight font-bold break-words lg:text-5xl lg:leading-tight">
                        {post.title}
                    </h1>
                    {post.publishedAt && (
                        <time
                            dateTime={post.publishedAt}
                            className="mt-2.5 block text-muted"
                        >
                            {bnDate(post.publishedAt)}
                        </time>
                    )}
                </header>
                <Markdown content={post.content} />
            </article>
            <CourseTeaser />
        </Container>
    )
}

export default PostPage
