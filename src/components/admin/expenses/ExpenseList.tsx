'use client'

import { PlusOutlined, RightOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Button, Pagination, Spin } from 'antd'
import Link from 'next/link'
import { useState } from 'react'
import { listExpenses } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatTaka } from '@/lib/admin/money'
import { formatDay } from '@/lib/admin/month'
import { ExpensesPageHeader } from './ExpensesPageHeader'
import { MonthSwitcher } from './MonthSwitcher'
import { useMonthParam } from './useMonthParam'

const PER_PAGE = 20

const itemsLabel = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`

/** Every expense of a month, newest first; each opens its edit page. */
export const ExpenseList = () => {
    const [month, setMonth] = useMonthParam()
    const [page, setPage] = useState(1)

    // A new month starts from the first page.
    const [lastMonth, setLastMonth] = useState(month)
    if (lastMonth !== month) {
        setLastMonth(month)
        setPage(1)
    }

    const params = { month, currentPage: page, perPage: PER_PAGE }
    const query = useQuery({
        queryKey: ['expenses', params],
        queryFn: () => listExpenses(params),
        placeholderData: keepPreviousData,
    })

    const renderBody = () => {
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        if (query.isPending)
            return (
                <div className="flex justify-center py-12">
                    <Spin />
                </div>
            )
        if (query.data.data.length === 0)
            return (
                <div className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
                    No expenses this month.
                </div>
            )
        return (
            <ul
                className={`m-0 list-none divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200 bg-white p-0 ${query.isPlaceholderData ? 'opacity-60' : ''}`}
            >
                {query.data.data.map((expense) => (
                    <li key={expense.id}>
                        <Link
                            href={`/admin/expenses/${expense.id}/edit`}
                            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-50"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="w-12 shrink-0 text-xs text-zinc-500 tabular-nums">
                                    {formatDay(expense.spentOn)}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-sm text-zinc-950">
                                        {expense.note ?? itemsLabel(expense.itemCount)}
                                    </span>
                                    {expense.note && (
                                        <span className="text-xs text-zinc-500">
                                            {itemsLabel(expense.itemCount)}
                                        </span>
                                    )}
                                </span>
                            </div>
                            <span className="flex shrink-0 items-center gap-2 text-sm text-zinc-950 tabular-nums">
                                {formatTaka(expense.total)}
                                <RightOutlined className="text-xs text-zinc-400" />
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        )
    }

    return (
        <>
            <ExpensesPageHeader
                title="All expenses"
                subtitle="Every expense of the month, newest first"
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <MonthSwitcher month={month} onChange={setMonth} />
                        <Link href="/admin/expenses/new">
                            <Button type="primary" icon={<PlusOutlined />}>
                                Add expense
                            </Button>
                        </Link>
                    </div>
                }
            />
            {renderBody()}
            {(query.data?.total ?? 0) > PER_PAGE && (
                <Pagination
                    className="mt-4 flex justify-end"
                    current={page}
                    pageSize={PER_PAGE}
                    total={query.data?.total ?? 0}
                    onChange={setPage}
                    showSizeChanger={false}
                    simple
                />
            )}
        </>
    )
}
