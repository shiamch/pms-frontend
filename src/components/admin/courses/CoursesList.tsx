'use client'

import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
    Alert,
    Button,
    Card,
    Empty,
    Grid,
    Input,
    Pagination,
    Select,
    Space,
    Spin,
    Table,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import Link from 'next/link'
import { useState } from 'react'
import { listCourses } from '@/lib/admin/courses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { useDebouncedValue } from '@/lib/admin/use-debounced-value'
import { formatDate } from '@/lib/format-date'
import type { CourseSummary, PublishStatus } from '@/types/course'
import { StatusTag } from '../blogs/StatusTag'
import { DeleteCourseButton } from './CourseForm'

const PER_PAGE = 10

type StatusFilter = PublishStatus | 'all'

const editHref = (course: CourseSummary) => `/admin/courses/${course.id}/edit`

const lessonLabel = (count: number) => `${count} ${count === 1 ? 'lesson' : 'lessons'}`

const columns: ColumnsType<CourseSummary> = [
    {
        title: 'Title',
        dataIndex: 'title',
        render: (title: string, course) => (
            <Link href={editHref(course)} className="font-medium break-words">
                {title}
            </Link>
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        width: 120,
        render: (status: PublishStatus) => <StatusTag status={status} />,
    },
    {
        title: 'Lessons',
        dataIndex: 'lessonCount',
        width: 110,
        render: lessonLabel,
    },
    {
        title: 'Updated',
        dataIndex: 'updatedAt',
        width: 140,
        render: (date: string) => (
            <span className="text-zinc-500">{formatDate(date)}</span>
        ),
    },
    {
        title: 'Actions',
        key: 'actions',
        width: 200,
        render: (_, course) => (
            <Space>
                <Link href={editHref(course)}>
                    <Button icon={<EditOutlined />}>Edit</Button>
                </Link>
                <DeleteCourseButton course={course} />
            </Space>
        ),
    },
]

const CourseCards = ({ courses }: { courses: CourseSummary[] }) => (
    <div className="flex flex-col gap-3">
        {courses.map((course) => (
            <Card key={course.id} size="small">
                <Link
                    href={editHref(course)}
                    className="block font-medium break-words text-neutral-900"
                >
                    {course.title}
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-neutral-500">
                    <StatusTag status={course.status} />
                    <span>{lessonLabel(course.lessonCount)}</span>
                    <span>Updated {formatDate(course.updatedAt)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link href={editHref(course)}>
                        <Button icon={<EditOutlined />} block>
                            Edit
                        </Button>
                    </Link>
                    <DeleteCourseButton course={course} block />
                </div>
            </Card>
        ))}
    </div>
)

const NewCourseButton = ({ block }: { block?: boolean }) => (
    <Button type="primary" icon={<PlusOutlined />} block={block}>
        New course
    </Button>
)

const EmptyState = ({ filtered }: { filtered: boolean }) => (
    <Empty description={filtered ? 'No courses match your filters' : 'No courses yet'}>
        {!filtered && (
            <Link href="/admin/courses/new">
                <NewCourseButton />
            </Link>
        )}
    </Empty>
)

/** Admin course list with search, status filter and pagination. Table on desktop, cards on phones. */
export const CoursesList = () => {
    const screens = Grid.useBreakpoint()
    const [q, setQ] = useState('')
    const [status, setStatus] = useState<StatusFilter>('all')
    const [page, setPage] = useState(1)
    const debouncedQ = useDebouncedValue(q.trim(), 400)

    const params = {
        currentPage: page,
        perPage: PER_PAGE,
        ...(debouncedQ ? { q: debouncedQ } : {}),
        ...(status !== 'all' ? { status } : {}),
    }

    const query = useQuery({
        queryKey: ['courses', params],
        queryFn: () => listCourses(params),
        placeholderData: keepPreviousData,
    })

    // A search or filter change always starts from the first page.
    const [lastFilters, setLastFilters] = useState({ debouncedQ, status })
    if (lastFilters.debouncedQ !== debouncedQ || lastFilters.status !== status) {
        setLastFilters({ debouncedQ, status })
        setPage(1)
    }

    const courses = query.data?.data ?? []
    const total = query.data?.total ?? 0
    const filtered = Boolean(debouncedQ) || status !== 'all'

    // Deleting the last course of the last page leaves the page past the end.
    const lastPage = Math.ceil(total / PER_PAGE)
    if (!query.isFetching && total > 0 && page > lastPage) setPage(lastPage)

    const renderBody = () => {
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        if (query.isPending) {
            return (
                <div className="flex justify-center py-12">
                    <Spin />
                </div>
            )
        }
        if (courses.length === 0) return <EmptyState filtered={filtered} />
        if (!screens.md) return <CourseCards courses={courses} />
        return (
            <div className="overflow-hidden rounded-lg border border-zinc-200 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:uppercase [&_th]:tracking-[0.06em]">
                <Table<CourseSummary>
                    rowKey="id"
                    columns={columns}
                    dataSource={courses}
                    loading={query.isFetching}
                    pagination={false}
                    scroll={{ x: 720 }}
                />
            </div>
        )
    }

    return (
        <>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input.Search
                    allowClear
                    placeholder="Search by title"
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                    className="sm:max-w-xs"
                />
                <Select<StatusFilter>
                    aria-label="Status"
                    value={status}
                    onChange={setStatus}
                    className="sm:w-40"
                    options={[
                        { value: 'all', label: 'All statuses' },
                        { value: 'draft', label: 'Draft' },
                        { value: 'published', label: 'Published' },
                    ]}
                />
                <Link href="/admin/courses/trash" className="sm:ml-auto">
                    <Button icon={<DeleteOutlined />} block>
                        Trash
                    </Button>
                </Link>
                <Link href="/admin/courses/new">
                    <NewCourseButton block />
                </Link>
            </div>
            {renderBody()}
            {total > PER_PAGE && (
                <Pagination
                    className="mt-4 flex justify-end"
                    current={page}
                    pageSize={PER_PAGE}
                    total={total}
                    onChange={setPage}
                    showSizeChanger={false}
                    simple={!screens.md}
                    showTotal={(all, range) => `${range[0]}–${range[1]} of ${all}`}
                />
            )}
        </>
    )
}
