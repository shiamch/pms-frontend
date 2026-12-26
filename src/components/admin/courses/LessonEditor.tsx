'use client'

import { ArrowLeftOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Result, Spin } from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { getCourse, getLesson } from '@/lib/admin/courses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { lessonHref } from '@/lib/course-nav'
import type { LessonDetail } from '@/types/course'
import { draftKeys, useHasDraft } from './draft-store'
import { guardLeave } from './guard-leave'
import { LessonForm } from './LessonForm'
import { previewHref } from './preview/preview-links'
import { ViewLinks } from './ViewLinks'

const isId = (value: number) => Number.isInteger(value) && value > 0

const isNotFound = (err: unknown) => isAxiosError(err) && err.response?.status === 404

const retry = (count: number, err: unknown) => !isNotFound(err) && count < 1

const courseHref = (courseId: number) => `/admin/courses/${courseId}/edit`

const NotFound = ({ title, courseId }: { title: string; courseId: number }) => (
    <Result
        status="404"
        title={title}
        extra={
            <Link href={courseHref(courseId)}>
                <Button type="primary">Back to course</Button>
            </Link>
        }
    />
)

const LoadFailed = ({
    error,
    retrying,
    onRetry,
}: {
    error: unknown
    retrying: boolean
    onRetry: () => void
}) => (
    <Alert
        type="error"
        showIcon
        title={getErrorMessage(error)}
        action={
            <Button loading={retrying} onClick={onRetry}>
                Retry
            </Button>
        }
    />
)

const Loading = () => (
    <div className="flex justify-center py-12">
        <Spin />
    </div>
)

const LessonPage = ({
    heading,
    courseId,
    actions,
    children,
}: {
    heading: string
    courseId: number
    actions?: ReactNode
    children: ReactNode
}) => (
    <>
        <Link href={courseHref(courseId)} onClick={guardLeave}>
            <ArrowLeftOutlined /> Back to course
        </Link>
        <div className="mt-2 mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1 className="m-0 text-2xl font-semibold break-words">{heading}</h1>
            {actions}
        </div>
        {children}
    </>
)

const LessonLinks = ({ lesson, unsaved }: { lesson: LessonDetail; unsaved: boolean }) => {
    const { id, courseId, slug, status } = lesson
    // Without the course there is no link to the live page, but the rest works.
    const { data: course } = useQuery({
        queryKey: ['course', courseId],
        queryFn: () => getCourse(courseId),
        retry,
    })
    const isPublic = status === 'published' && course?.status === 'published'
    return (
        <ViewLinks
            preview={previewHref(courseId, id)}
            live={isPublic ? lessonHref(course.slug, slug) : null}
            unsaved={unsaved}
        />
    )
}

/** The form for a new lesson, once the section is known to be part of the course. */
export const NewLesson = ({
    courseId,
    sectionId,
}: {
    courseId: number
    sectionId: number
}) => {
    const unsaved = useHasDraft(draftKeys.newLesson(sectionId))
    const valid = isId(courseId) && isId(sectionId)
    const query = useQuery({
        queryKey: ['course', courseId],
        queryFn: () => getCourse(courseId),
        enabled: valid,
        retry,
    })
    const notFound = <NotFound title="Section not found" courseId={courseId} />
    const found = query.data?.sections.some((section) => section.id === sectionId)

    if (!valid) return notFound
    // Unsaved text stays readable even if its section is gone.
    if (!found && !unsaved) {
        if (isNotFound(query.error)) return notFound
        // A cached course may not have a newly added section yet.
        if (query.isFetching && !query.isError) return <Loading />
        if (query.isError)
            return (
                <LoadFailed
                    error={query.error}
                    retrying={query.isFetching}
                    onRetry={() => query.refetch()}
                />
            )
        return notFound
    }
    return (
        <LessonPage heading="New lesson" courseId={courseId}>
            <LessonForm courseId={courseId} sectionId={sectionId} />
        </LessonPage>
    )
}

/** Loads a lesson of the course and shows its edit form. */
export const EditLesson = ({
    courseId,
    lessonId,
}: {
    courseId: number
    lessonId: number
}) => {
    const unsaved = useHasDraft(draftKeys.lesson(lessonId))
    const valid = isId(lessonId)
    const query = useQuery({
        queryKey: ['lesson', lessonId],
        queryFn: () => getLesson(lessonId),
        enabled: valid,
        retry,
    })
    const notFound = <NotFound title="Lesson not found" courseId={courseId} />

    if (!valid) return notFound
    // Unsaved text stays readable even if its lesson is gone.
    if (isNotFound(query.error) && !(unsaved && query.data)) return notFound
    // A failed refetch keeps the page, so unsaved text is not lost.
    if (!query.data) {
        if (!query.isError) return <Loading />
        return (
            <LoadFailed
                error={query.error}
                retrying={query.isFetching}
                onRetry={() => query.refetch()}
            />
        )
    }
    if (query.data.courseId !== courseId) return notFound
    return (
        <LessonPage
            heading="Edit lesson"
            courseId={courseId}
            actions={<LessonLinks lesson={query.data} unsaved={unsaved} />}
        >
            <LessonForm
                courseId={courseId}
                sectionId={query.data.sectionId}
                lesson={query.data}
            />
        </LessonPage>
    )
}
