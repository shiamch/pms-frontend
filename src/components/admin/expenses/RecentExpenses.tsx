import Link from 'next/link'
import { formatTaka } from '@/lib/admin/money'
import { formatDay } from '@/lib/admin/month'
import type { ExpenseSummary } from '@/types/expense'
import { Panel } from './Panel'

const itemsLabel = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`

/** The latest expenses of the month, newest first. Each opens its edit page. */
export const RecentExpenses = ({
    expenses,
    month,
}: {
    expenses: ExpenseSummary[]
    month: string
}) => (
    <Panel
        title="Recent expenses"
        extra={
            <Link
                href={`/admin/expenses/list?month=${month}`}
                className="text-xs text-zinc-500"
            >
                See all
            </Link>
        }
    >
        {expenses.length === 0 ? (
            <p className="m-0 text-sm text-zinc-500">
                No expenses this month yet.{' '}
                <Link href="/admin/expenses/new">Add one</Link>
            </p>
        ) : (
            <ul className="m-0 flex list-none flex-col divide-y divide-zinc-100 p-0">
                {expenses.map((expense) => (
                    <li key={expense.id}>
                        <Link
                            href={`/admin/expenses/${expense.id}/edit`}
                            className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 hover:bg-zinc-50"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="w-12 shrink-0 text-xs text-zinc-500 tabular-nums">
                                    {formatDay(expense.spentOn)}
                                </span>
                                <span className="truncate text-sm text-zinc-950">
                                    {expense.note ?? itemsLabel(expense.itemCount)}
                                </span>
                            </div>
                            <div className="shrink-0 text-right">
                                <div className="text-sm text-zinc-950 tabular-nums">
                                    {formatTaka(expense.total)}
                                </div>
                                {expense.note && (
                                    <div className="text-xs text-zinc-500">
                                        {itemsLabel(expense.itemCount)}
                                    </div>
                                )}
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        )}
    </Panel>
)
