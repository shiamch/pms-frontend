import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CourseCard } from '@/components/public/courses/CourseCard'
import { LoadError } from '@/components/public/LoadError'
import { Pagination } from '@/components/public/Pagination'
import { listPublishedCourses } from '@/lib/public-courses'

/** Metadata of the course list. */
export const metadata: Metadata = {
    title: 'Courses',
    alternates: { canonical: '/courses' },
}

const toPage = (value: string | string[] | undefined) => {
    const n = Number(Array.isArray(value) ? value[0] : value)
    return Number.isInteger(n) && n > 0 ? n : 1
}

const Results = async ({ searchParams }: PageProps<'/courses'>) => {
    const page = toPage((await searchParams).page)
    const result = await listPublishedCourses({ page })

    if (!result)
        return (
            <LoadError message="Couldn't load courses right now. Please try again later." />
        )
    if (result.data.length === 0)
        return <p className="text-neutral-600">No courses yet.</p>

    return (
        <>
            <div className="space-y-6">
                {result.data.map((course) => (
                    <CourseCard key={course.id} course={course} />
                ))}
            </div>
            <Pagination
                basePath="/courses"
                page={page}
                totalPages={Math.ceil(result.total / result.perPage)}
            />
        </>
    )
}

/** `/courses`: published courses, newest first. */
const CoursesPage = (props: PageProps<'/courses'>) => (
    <>
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Courses</h1>
        <Suspense fallback={<p className="text-neutral-500">Loading courses…</p>}>
            <Results {...props} />
        </Suspense>
    </>
)

export default CoursesPage
