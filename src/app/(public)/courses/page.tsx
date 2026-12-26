import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'
import { CourseGrid } from '@/components/public/courses/CourseCard'
import { ListPage } from '@/components/public/ListPage'
import { LoadError } from '@/components/public/LoadError'
import { Pagination } from '@/components/public/Pagination'
import { SearchForm } from '@/components/public/SearchForm'
import { listPublishedCourses } from '@/lib/public-courses'
import { firstParam, toPage } from '@/lib/search-params'

/** Metadata of the course list. */
export const metadata: Metadata = {
    title: 'সব course',
    alternates: { canonical: '/courses' },
}

const Results = async ({ page, q }: { page: number; q: string }) => {
    const result = await listPublishedCourses({ page, q })

    if (!result)
        return (
            <LoadError message="Course-গুলো এখন আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" />
        )
    if (result.data.length === 0)
        return (
            <p>{q ? `“${q}”-এর সাথে মেলে এমন course নেই।` : 'এখনো কোনো course নেই।'}</p>
        )

    return (
        <>
            <CourseGrid courses={result.data} />
            <div className="mt-8">
                <Pagination
                    basePath="/courses"
                    page={page}
                    totalPages={Math.ceil(result.total / result.perPage)}
                    q={q}
                />
            </div>
        </>
    )
}

const Page = ({ q, children }: { q?: string; children: ReactNode }) => (
    <ListPage
        title="সব course"
        search={
            <SearchForm
                action="/courses"
                label="Course খুঁজুন"
                placeholder="যেমন: JavaScript"
                q={q}
            />
        }
    >
        {children}
    </ListPage>
)

const FoundCourses = async ({ searchParams }: PageProps<'/courses'>) => {
    const params = await searchParams
    const q = firstParam(params.q)?.trim() ?? ''
    return (
        <Page q={q}>
            <Results page={toPage(params.page)} q={q} />
        </Page>
    )
}

/** `/courses`: published courses, newest first, with a search. */
const CoursesPage = (props: PageProps<'/courses'>) => (
    <Suspense
        fallback={
            <Page>
                <p className="text-muted">Course আসছে…</p>
            </Page>
        }
    >
        <FoundCourses {...props} />
    </Suspense>
)

export default CoursesPage
