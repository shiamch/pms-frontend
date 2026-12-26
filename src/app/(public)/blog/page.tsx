import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'
import { ListPage } from '@/components/public/ListPage'
import { LoadError } from '@/components/public/LoadError'
import { Pagination } from '@/components/public/Pagination'
import { PostList } from '@/components/public/PostCard'
import { SearchForm } from '@/components/public/SearchForm'
import { listPublishedPosts } from '@/lib/public-api'
import { firstParam, toPage } from '@/lib/search-params'

export const metadata: Metadata = {
    title: 'ব্লগ',
    alternates: { canonical: '/blog' },
}

const Page = ({ q, children }: { q?: string; children: ReactNode }) => (
    <ListPage
        title="ব্লগ"
        search={
            <SearchForm action="/blog" label="লেখা খুঁজুন" placeholder="লেখা খুঁজুন" q={q} />
        }
    >
        {children}
    </ListPage>
)

const Results = async ({ page, q }: { page: number; q: string }) => {
    const result = await listPublishedPosts({ page, q })
    if (!result) return <LoadError />
    if (result.data.length === 0)
        return <p>{q ? `“${q}”-এর সাথে মেলে এমন লেখা নেই।` : 'এখনো কোনো লেখা নেই।'}</p>

    return (
        <>
            <div className="-mt-7">
                <PostList posts={result.data} />
            </div>
            <Pagination
                basePath="/blog"
                page={page}
                totalPages={Math.ceil(result.total / result.perPage)}
                q={q}
            />
        </>
    )
}

const FoundPosts = async ({ searchParams }: PageProps<'/blog'>) => {
    const params = await searchParams
    const q = firstParam(params.q)?.trim() ?? ''
    return (
        <Page q={q}>
            <Results page={toPage(params.page)} q={q} />
        </Page>
    )
}

/** `/blog`: published posts, newest first, with a search. */
const BlogPage = (props: PageProps<'/blog'>) => (
    <Suspense
        fallback={
            <Page>
                <p className="text-muted">লেখা আসছে…</p>
            </Page>
        }
    >
        <FoundPosts {...props} />
    </Suspense>
)

export default BlogPage
