'use client'

import { DownOutlined, PlusOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Button, Dropdown, Spin } from 'antd'
import Link from 'next/link'
import { getExpenseDashboard } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { CategoryBudgets } from './CategoryBudgets'
import { DailyChart } from './DailyChart'
import { MonthSwitcher } from './MonthSwitcher'
import { PendingRecurringCard } from './PendingRecurringCard'
import { RecentExpenses } from './RecentExpenses'
import { SummaryCards } from './SummaryCards'
import { useMonthParam } from './useMonthParam'
import { WeeklyCard } from './WeeklyCard'

/** The expense sub-pages, for the "Manage" menu. */
const manageLinks = (month: string) => [
    { key: 'list', label: 'All expenses', href: `/admin/expenses/list?month=${month}` },
    { key: 'budget', label: 'Budget', href: `/admin/expenses/budget?month=${month}` },
    { key: 'recurring', label: 'Recurring payments', href: '/admin/expenses/recurring' },
    { key: 'catalog', label: 'Categories & products', href: '/admin/expenses/catalog' },
]

/**
 * The expense dashboard for one month (this month unless `?month=YYYY-MM` says
 * otherwise). The month lives in the URL so a reload or a shared link keeps it.
 */
export const ExpenseDashboard = () => {
    const [month, setMonth] = useMonthParam()

    const query = useQuery({
        queryKey: ['expense-dashboard', month],
        queryFn: () => getExpenseDashboard(month),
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

        const dashboard = query.data
        return (
            <div
                className={query.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}
            >
                <SummaryCards dashboard={dashboard} />
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    {/* On phones the "due" list comes first: it is what needs action. */}
                    <div className="flex flex-col gap-4 lg:order-last">
                        <PendingRecurringCard
                            items={dashboard.pendingRecurring}
                            month={dashboard.month}
                        />
                        <WeeklyCard month={month} />
                    </div>
                    <div className="flex min-w-0 flex-col gap-4">
                        <CategoryBudgets
                            categories={dashboard.categories}
                            month={dashboard.month}
                        />
                        <DailyChart daily={dashboard.daily} />
                        <RecentExpenses
                            expenses={dashboard.recent}
                            month={dashboard.month}
                        />
                    </div>
                </div>
            </div>
        )
    }

    return (
        <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="m-0 text-2xl font-semibold tracking-tight text-zinc-950">
                        Expenses
                    </h1>
                    <p className="m-0 mt-1 text-sm text-zinc-500">
                        Where your money goes, month by month
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <MonthSwitcher month={month} onChange={setMonth} />
                    <Dropdown
                        trigger={['click']}
                        menu={{
                            items: manageLinks(month).map(({ key, label, href }) => ({
                                key,
                                label: <Link href={href}>{label}</Link>,
                            })),
                        }}
                    >
                        <Button>
                            Manage <DownOutlined />
                        </Button>
                    </Dropdown>
                    <Link href="/admin/expenses/new">
                        <Button type="primary" icon={<PlusOutlined />}>
                            Add expense
                        </Button>
                    </Link>
                </div>
            </div>
            {renderBody()}
        </>
    )
}
