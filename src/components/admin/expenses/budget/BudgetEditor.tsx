'use client'

import { CopyOutlined, SaveOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, InputNumber, Spin } from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import {
    copyPreviousBudget,
    getBudget,
    listCategories,
    saveBudget,
} from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatTaka, toPoisha, toTaka } from '@/lib/admin/money'
import { formatMonth, shiftMonth } from '@/lib/admin/month'
import { useUnsavedChanges } from '@/lib/admin/use-unsaved-changes'
import type { ExpenseCategory, MonthBudget } from '@/types/expense'
import { catalogKeys } from '../catalog/catalog-queries'
import { ExpensesPageHeader } from '../ExpensesPageHeader'
import { MonthSwitcher } from '../MonthSwitcher'
import { useMonthParam } from '../useMonthParam'

/** Quiet bordered message with an optional action, in the admin's neutral look. */
const Notice = ({
    title,
    action,
    children,
}: {
    title: string
    action?: ReactNode
    children: ReactNode
}) => (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3">
        <div className="min-w-0">
            <div className="text-sm font-medium text-zinc-950">{title}</div>
            <div className="text-sm text-zinc-500">{children}</div>
        </div>
        {action}
    </div>
)

/** Amounts in taka by category id; undefined = no budget for that category. */
type Amounts = Record<number, number | undefined>

const toAmounts = (budget: MonthBudget): Amounts =>
    Object.fromEntries(budget.items.map((b) => [b.categoryId, toTaka(b.amount)]))

/** Every month's budget queries, so saving refreshes the dashboard too. */
const useRefreshBudget = () => {
    const queryClient = useQueryClient()
    return () =>
        Promise.all(
            [['budget'], ['expense-dashboard']].map((queryKey) =>
                queryClient.invalidateQueries({ queryKey }),
            ),
        )
}

/**
 * One amount per category for one month. Hidden categories are listed only
 * when they already have a budget this month. Saving replaces the month's
 * whole budget; an empty amount removes that category's budget.
 */
const BudgetForm = ({
    month,
    budget,
    categories,
}: {
    month: string
    budget: MonthBudget
    categories: ExpenseCategory[]
}) => {
    const { message } = App.useApp()
    const refresh = useRefreshBudget()
    const [amounts, setAmounts] = useState<Amounts>(() => toAmounts(budget))
    const [dirty, setDirty] = useState(false)
    useUnsavedChanges(dirty)

    const budgeted = new Set(budget.items.map((b) => b.categoryId))
    const rows = categories.filter((c) => c.isActive || budgeted.has(c.id))
    const total = rows.reduce((sum, c) => sum + toPoisha(amounts[c.id] ?? 0), 0)

    const save = useMutation({
        mutationFn: () =>
            saveBudget(
                month,
                rows
                    .filter((c) => toPoisha(amounts[c.id] ?? 0) > 0)
                    .map((c) => ({
                        categoryId: c.id,
                        amount: toPoisha(amounts[c.id] ?? 0),
                    })),
            ),
        onSuccess: async (saved) => {
            setDirty(false)
            message.success(
                `Budget for ${formatMonth(month)} saved: ${formatTaka(saved.total)}`,
            )
            await refresh()
        },
        onError: (err) => message.error(getErrorMessage(err)),
    })

    const copy = useMutation({
        mutationFn: () => copyPreviousBudget(month),
        onSuccess: async () => {
            message.success(`Copied from ${formatMonth(shiftMonth(month, -1))}`)
            await refresh()
        },
        onError: (err) =>
            message.error(
                isAxiosError(err) && err.response?.status === 404
                    ? `${formatMonth(shiftMonth(month, -1))} has no budget to copy.`
                    : getErrorMessage(err),
            ),
    })

    if (rows.length === 0)
        return (
            <Notice title="Add categories first">
                Budgets are set per category. Create a few under{' '}
                <Link href="/admin/expenses/catalog">Categories &amp; products</Link>.
            </Notice>
        )

    return (
        <div className="max-w-2xl">
            {budget.items.length === 0 && (
                <Notice
                    title={`No budget for ${formatMonth(month)} yet`}
                    action={
                        <Button
                            icon={<CopyOutlined />}
                            loading={copy.isPending}
                            onClick={() => copy.mutate()}
                        >
                            Copy last month
                        </Button>
                    }
                >
                    Fill in the amounts below, or start from last month&apos;s budget.
                </Notice>
            )}
            <ul className="m-0 list-none divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200 bg-white p-0">
                {rows.map((category) => (
                    <li
                        key={category.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                        <label
                            htmlFor={`budget-${category.id}`}
                            className={`min-w-0 truncate text-sm ${category.isActive ? 'text-zinc-950' : 'text-zinc-400'}`}
                        >
                            {category.name}
                        </label>
                        <InputNumber
                            id={`budget-${category.id}`}
                            min={0}
                            prefix="৳"
                            placeholder="No budget"
                            value={amounts[category.id]}
                            onChange={(value) => {
                                setDirty(true)
                                setAmounts((current) => ({
                                    ...current,
                                    [category.id]: value ?? undefined,
                                }))
                            }}
                            className="!w-40 shrink-0"
                        />
                    </li>
                ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-zinc-500">
                    Total{' '}
                    <span className="ml-1 text-lg font-semibold text-zinc-950 tabular-nums">
                        {formatTaka(total)}
                    </span>
                </div>
                <Button
                    type="primary"
                    icon={<SaveOutlined />}
                    loading={save.isPending}
                    disabled={!dirty}
                    onClick={() => save.mutate()}
                >
                    Save budget
                </Button>
            </div>
        </div>
    )
}

/** The budget page: pick a month, set an amount per category. */
export const BudgetEditor = () => {
    const [month, setMonth] = useMonthParam()
    const budget = useQuery({
        queryKey: ['budget', month],
        queryFn: () => getBudget(month),
    })
    const categories = useQuery({
        queryKey: catalogKeys.categories,
        queryFn: () => listCategories(),
    })

    const renderBody = () => {
        const error = budget.error ?? categories.error
        if (error) return <Alert type="error" showIcon title={getErrorMessage(error)} />
        if (!budget.data || !categories.data)
            return (
                <div className="flex justify-center py-12">
                    <Spin />
                </div>
            )
        return (
            <BudgetForm
                // A new month or freshly saved data starts the form again.
                key={`${month}-${budget.dataUpdatedAt}`}
                month={month}
                budget={budget.data}
                categories={categories.data}
            />
        )
    }

    return (
        <>
            <ExpensesPageHeader
                title="Budget"
                subtitle="How much you plan to spend per category, month by month"
                actions={<MonthSwitcher month={month} onChange={setMonth} allowFuture />}
            />
            {renderBody()}
        </>
    )
}
