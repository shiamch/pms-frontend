import { Tooltip } from 'antd'
import { formatTaka } from '@/lib/admin/money'
import { formatDay } from '@/lib/admin/month'
import type { ExpenseDashboard } from '@/types/expense'
import { Panel } from './Panel'

/** Days that get a label under the chart. */
const LABELLED_DAYS = new Set([1, 5, 10, 15, 20, 25])

/** One bar per day of the month, so big shopping days stand out. */
export const DailyChart = ({ daily }: { daily: ExpenseDashboard['daily'] }) => {
    const max = Math.max(...daily.map((day) => day.total), 0)
    const total = daily.reduce((sum, day) => sum + day.total, 0)

    return (
        <Panel
            title="Day by day"
            extra={
                <span className="text-xs text-zinc-500 tabular-nums">
                    {formatTaka(total)} in all
                </span>
            }
        >
            <div className="flex h-32 items-end gap-[2px]">
                {daily.map((day) => {
                    const label = `${formatDay(day.date)}: ${formatTaka(day.total)}`
                    // Days without spending keep a thin grey line so the month's shape stays visible.
                    const height = max > 0 ? Math.max((day.total / max) * 100, 2) : 2
                    return (
                        <Tooltip key={day.date} title={label}>
                            <div
                                role="img"
                                aria-label={label}
                                className={`flex-1 rounded-t-sm ${day.total > 0 ? 'bg-zinc-900' : 'bg-zinc-200'}`}
                                style={{ height: `${height}%` }}
                            />
                        </Tooltip>
                    )
                })}
            </div>
            <div className="mt-1 flex gap-[2px] text-[10px] text-zinc-500 tabular-nums">
                {daily.map((day) => {
                    const dayOfMonth = Number(day.date.slice(8, 10))
                    return (
                        <span key={day.date} className="flex-1 text-center">
                            {LABELLED_DAYS.has(dayOfMonth) ? dayOfMonth : ''}
                        </span>
                    )
                })}
            </div>
        </Panel>
    )
}
