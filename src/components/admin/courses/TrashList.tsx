'use client'

import { ArrowLeftOutlined, DeleteOutlined, UndoOutlined } from '@ant-design/icons'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { Alert, App, Button, Empty, Pagination, Popconfirm, Spin, Tag } from 'antd'
import Link from 'next/link'
import { useState } from 'react'
import { getErrorMessage } from '@/lib/admin/errors'
import { deleteForever, listTrash, restoreTrash } from '@/lib/admin/trash-api'
import { formatDate } from '@/lib/format-date'
import type { TrashItem } from '@/types/course'
import { useReloadCourses } from './use-trashed-message'

const PER_PAGE = 10

const LABELS = { course: 'Course', section: 'Section', lesson: 'Lesson' }

const FOREVER_WARNING = {
    course: 'Its lessons and student progress are deleted too. This cannot be undone.',
    section: 'Its lessons and student progress are deleted too. This cannot be undone.',
    lesson: 'Student progress on it is deleted too. This cannot be undone.',
}

const foreverWarning = ({ type, separateItems }: TrashItem) => {
    if (separateItems === 0) return FOREVER_WARNING[type]
    const others = separateItems === 1 ? '1 other item' : `${separateItems} other items`
    return `${others} in this trash came from it and will be deleted too. ${FOREVER_WARNING[type]}`
}

const RestoreButton = ({
    item,
    busy,
    onRestore,
}: {
    item: TrashItem
    busy: boolean
    onRestore: () => void
}) => {
    const button = (
        <Button
            icon={<UndoOutlined />}
            disabled={busy}
            aria-label={`Restore ${item.title}`}
            onClick={item.willBePublic ? undefined : onRestore}
        >
            Restore
        </Button>
    )
    if (!item.willBePublic) return button
    return (
        <Popconfirm
            title={`Restore “${item.title}”?`}
            description="It was published, so visitors will see it again at once."
            okText="Restore and publish"
            onConfirm={onRestore}
        >
            {button}
        </Popconfirm>
    )
}

const TrashRow = ({ item }: { item: TrashItem }) => {
    const { message } = App.useApp()
    const reload = useReloadCourses()
    const mutation = useMutation({
        mutationFn: async ({ action }: { action: 'restore' | 'delete' }) => {
            await (action === 'restore' ? restoreTrash([item]) : deleteForever(item))
            return action === 'restore' ? 'Restored' : 'Deleted forever'
        },
        // No return: a message can be awaited, and the reload would wait for it to close.
        onSuccess: (text) => {
            message.success(text)
        },
        onError: (err) => {
            message.error(getErrorMessage(err))
        },
        onSettled: reload,
    })
    const busy = mutation.isPending

    return (
        <li className="flex flex-col gap-3 border-b border-zinc-200 p-4 last:border-0 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 font-medium break-words">{item.title}</span>
                    <Tag>{LABELS[item.type]}</Tag>
                </div>
                <p className="m-0 mt-1 text-sm break-words text-zinc-500">
                    {item.type !== 'course' && `From ${item.courseTitle} · `}
                    Moved to trash {formatDate(item.deletedAt)}
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                <RestoreButton
                    item={item}
                    busy={busy}
                    onRestore={() => mutation.mutate({ action: 'restore' })}
                />
                <Popconfirm
                    title={`Delete “${item.title}” forever?`}
                    description={foreverWarning(item)}
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => mutation.mutate({ action: 'delete' })}
                >
                    <Button
                        danger
                        icon={<DeleteOutlined />}
                        disabled={busy}
                        aria-label={`Delete ${item.title} forever`}
                    >
                        Delete forever
                    </Button>
                </Popconfirm>
            </div>
        </li>
    )
}

/** Trashed courses, sections and lessons, to restore or delete for good. */
export const TrashList = () => {
    const [page, setPage] = useState(1)
    const query = useQuery({
        queryKey: ['trash', page],
        queryFn: () => listTrash({ currentPage: page, perPage: PER_PAGE }),
        placeholderData: keepPreviousData,
    })
    const total = query.data?.total ?? 0

    // Emptying the last page leaves the page past the end.
    const lastPage = Math.ceil(total / PER_PAGE)
    if (!query.isFetching && total > 0 && page > lastPage) setPage(lastPage)

    const renderBody = () => {
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        if (!query.data)
            return (
                <div className="flex justify-center py-12">
                    <Spin />
                </div>
            )
        if (total === 0) return <Empty description="The trash is empty" />
        return (
            <ul className="m-0 list-none rounded-lg border border-zinc-200 p-0">
                {query.data.data.map((item) => (
                    <TrashRow key={`${item.type}-${item.id}`} item={item} />
                ))}
            </ul>
        )
    }

    return (
        <>
            <Link href="/admin/courses">
                <ArrowLeftOutlined /> Back to courses
            </Link>
            <h1 className="mt-2 mb-1 text-2xl font-semibold">Trash</h1>
            <p className="mt-0 mb-4 text-sm text-zinc-500">
                Items stay here, with student progress, until you restore them or delete
                them forever.
            </p>
            {renderBody()}
            {total > PER_PAGE && (
                <Pagination
                    className="mt-4 flex justify-end"
                    current={page}
                    pageSize={PER_PAGE}
                    total={total}
                    onChange={setPage}
                    showSizeChanger={false}
                />
            )}
        </>
    )
}
