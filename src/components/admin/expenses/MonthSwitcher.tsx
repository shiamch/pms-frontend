'use client'

import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { currentMonth, formatMonth, shiftMonth } from '@/lib/admin/month'

/**
 * "‹ November 2026 ›". Stops at the current month, or one month later with
 * `allowFuture` (to plan next month's budget).
 */
export const MonthSwitcher = ({
    month,
    onChange,
    allowFuture = false,
}: {
    month: string
    onChange: (month: string) => void
    allowFuture?: boolean
}) => {
    const lastMonth = allowFuture ? shiftMonth(currentMonth(), 1) : currentMonth()
    const isCurrent = month >= lastMonth
    return (
        <div className="flex items-center gap-1">
            <Button
                icon={<LeftOutlined />}
                aria-label="Previous month"
                onClick={() => onChange(shiftMonth(month, -1))}
            />
            <span
                aria-live="polite"
                className="min-w-36 text-center text-sm font-medium text-zinc-950 tabular-nums"
            >
                {formatMonth(month)}
            </span>
            <Button
                icon={<RightOutlined />}
                aria-label="Next month"
                disabled={isCurrent}
                onClick={() => onChange(shiftMonth(month, 1))}
            />
        </div>
    )
}
