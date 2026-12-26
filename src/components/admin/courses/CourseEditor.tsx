'use client'

import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Result, Spin } from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import { getCourse } from '@/lib/admin/courses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { courseHref } from '@/lib/course-nav'
import { CourseForm } from './CourseForm'
import { CourseOutline } from './CourseOutline'
import { draftKeys, useHasDraft } from './draft-store'
import { previewHref } from './preview/preview-links'
import { ViewLinks } from './ViewLinks'

const isNotFound = (err: unknown) => isAxiosError(err) && err.response?.status === 404

const NotFound = () => (
    <Result
        status="404"
        title="Course not found"
        extra={
            <Link href="/admin/courses">
                <Button type="primary">Back to courses</Button>
            </Link>
        }
    />
)

/** Loads a course by id and shows its details form and outline. */
export const CourseEditor = ({ id }: { id: number }) => {
    const unsaved = useHasDraft(draftKeys.course(id))
    const valid = Number.isInteger(id) && id > 0
    const query = useQuery({
        queryKey: ['course', id],
        queryFn: () => getCourse(id),
        enabled: valid,
        retry: (count, err) => !isNotFound(err) && count < 1,
    })

    if (!valid) return <NotFound />
    // A failed refetch keeps the page, so unsaved details are not lost.
    if (!query.data) {
        if (isNotFound(query.error)) return <NotFound />
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        return (
            <div className="flex justify-center py-12">
                <Spin />
            </div>
        )
    }
    return (
        <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h1 className="m-0 text-2xl font-semibold break-words">Edit course</h1>
                <ViewLinks
                    preview={previewHref(id)}
                    live={
                        query.data.status === 'published'
                            ? courseHref(query.data.slug)
                            : null
                    }
                    unsaved={unsaved}
                />
            </div>
            <CourseForm course={query.data} />
            <CourseOutline
                key={`outline-${query.data.id}`}
                course={query.data}
                // The course is here but its latest fetch failed.
                outOfDate={query.isError}
                onReload={() => query.refetch()}
            />
        </>
    )
}
