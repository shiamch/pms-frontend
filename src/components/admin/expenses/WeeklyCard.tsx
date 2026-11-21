'use client'

import { useQuery } from '@tanstack/react-query'
import { Spin } from 'antd'
import { getWeeklyReport } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatTaka } from '@/lib/admin/money'
import { formatDay } from '@/lib/admin/month'
import { Panel } from './Panel'

/** "Nov 3 – 9", or just "Nov 31" for a one-day week. */
const weekLabel = (start: string, end: string) =>
    start === end ? formatDay(start) : `${formatDay(start)} – ${Number(end.slice(8, 10))}`

/** Spending per Saturday-to-Friday week of the month. */
export const WeeklyCard = ({ month }: { month: string }) => {
    const query = useQuery({
        queryKey: ['expense-weekly', month],
        queryFn: () => getWeeklyReport(month),
    })

    const renderBody = () => {
        if (query.isError)
            return (
                <p className="m-0 text-sm text-red-700">{getErrorMessage(query.error)}</p>
            )
        if (query.isPending)
            return (
                <div className="flex justify-center py-4">
                    <Spin />
                </div>
            )
        return (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {query.data.weeks.map((week) => (
                    <li
                        key={week.start}
                        className="flex items-baseline justify-between gap-3 text-sm"
                    >
                        <span className="text-zinc-700">
                            {weekLabel(week.start, week.end)}
                        </span>
                        <span
                            className={`tabular-nums ${week.total > 0 ? 'text-zinc-950' : 'text-zinc-400'}`}
                        >
                            {week.total > 0 ? formatTaka(week.total) : '—'}
                        </span>
                    </li>
                ))}
            </ul>
        )
    }

    return (
        <Panel
            title="Week by week"
            extra={<span className="text-xs text-zinc-500">Saturday to Friday</span>}
        >
            {renderBody()}
        </Panel>
    )
}
