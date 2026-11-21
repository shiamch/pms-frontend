import { Progress } from 'antd'
import Link from 'next/link'
import { formatTaka } from '@/lib/admin/money'
import type { DashboardCategory } from '@/types/expense'
import { Panel } from './Panel'

/** From this share of the budget on, a category is shown as "close to the limit". */
const WARN_AT = 80

const barColor = (percent: number) => {
    if (percent >= 100) return '#b91c1c' // red-700
    if (percent >= WARN_AT) return '#a16207' // yellow-700
    return '#18181b' // zinc-900, the admin primary
}

const CategoryRow = ({ category }: { category: DashboardCategory }) => {
    const { name, budget, spent, upcoming } = category
    const percent = budget ? Math.round((spent / budget) * 100) : 0

    return (
        <li>
            <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-medium text-zinc-950">{name}</span>
                <span className="shrink-0 text-sm text-zinc-950 tabular-nums">
                    {formatTaka(spent)}
                    {budget !== null && (
                        <span className="text-zinc-500"> / {formatTaka(budget)}</span>
                    )}
                </span>
            </div>
            {budget === null ? (
                <div className="text-xs text-zinc-500">No budget</div>
            ) : (
                <Progress
                    percent={Math.min(percent, 100)}
                    format={() => `${percent}%`}
                    strokeColor={barColor(percent)}
                    size="small"
                    aria-label={`${name}: ${percent}% of budget used`}
                />
            )}
            {upcoming > 0 && (
                <div className="text-xs text-zinc-500">
                    {formatTaka(upcoming)} still due
                </div>
            )}
        </li>
    )
}

/** Spending per category against its budget for the month. */
export const CategoryBudgets = ({
    categories,
    month,
}: {
    categories: DashboardCategory[]
    month: string
}) => (
    <Panel
        title="By category"
        extra={
            <Link
                href={`/admin/expenses/budget?month=${month}`}
                className="text-xs text-zinc-500"
            >
                Edit budget
            </Link>
        }
    >
        {categories.length === 0 ? (
            <p className="m-0 text-sm text-zinc-500">
                No spending or budgets this month yet.{' '}
                <Link href={`/admin/expenses/budget?month=${month}`}>Set a budget</Link>
            </p>
        ) : (
            <ul className="m-0 flex list-none flex-col gap-4 p-0">
                {categories.map((category) => (
                    <CategoryRow key={category.id} category={category} />
                ))}
            </ul>
        )}
    </Panel>
)
