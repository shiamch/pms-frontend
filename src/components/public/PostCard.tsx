import Link from 'next/link'
import { bnDate } from '@/lib/bangla'
import { toDescription } from '@/lib/markdown/describe'
import type { Blog } from '@/types/blog'

/** One post in a list: date, title and a short description. */
export const PostCard = ({ post }: { post: Blog }) => (
    <article className="gap-10 py-7 md:grid md:grid-cols-[190px_minmax(0,1fr)]">
        <p className="pt-1 text-base text-muted">
            {post.publishedAt && (
                <time dateTime={post.publishedAt}>{bnDate(post.publishedAt)}</time>
            )}
        </p>
        <div className="min-w-0">
            <h2 className="text-2xl leading-snug font-bold break-words">
                <Link href={`/blog/${post.slug}`} className="hover:text-brand">
                    {post.title}
                </Link>
            </h2>
            <p className="mt-1.5 max-w-[38em] break-words text-soft">
                {toDescription(post.content, post.excerpt)}
            </p>
        </div>
    </article>
)

/** A list of posts separated by dividers. */
export const PostList = ({ posts }: { posts: Blog[] }) => (
    <div className="divide-y divide-line">
        {posts.map((post) => (
            <PostCard key={post.id} post={post} />
        ))}
    </div>
)
