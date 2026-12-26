'use client'

import { Button } from 'antd'
import Link from 'next/link'
import { useState } from 'react'
import { formatTaka } from '@/lib/admin/money'
import { ordinalDay } from '@/lib/admin/month'
import type { PendingRecurring } from '@/types/expense'
import { Panel } from './Panel'
import { PayRecurringModal } from './recurring/PayRecurringModal'
import { SkipRecurringButton } from './recurring/SkipRecurringButton'

/**
 * Recurring payments (rent, bills) not paid or skipped for `month` yet, each
 * with "Paid" (record the real amount) and "Skip" (not needed this month).
 */
export const PendingRecurringCard = ({
    items,
    month,
}: {
    items: PendingRecurring[]
    month: string
}) => {
    const [paying, setPaying] = useState<PendingRecurring | null>(null)

    return (
        <Panel
            title="Due this month"
            extra={
                <Link href="/admin/expenses/recurring" className="text-xs text-zinc-500">
                    Manage
                </Link>
            }
        >
            {items.length === 0 ? (
                <p className="m-0 text-sm text-zinc-500">
                    Nothing left to pay this month.
                </p>
            ) : (
                <ul className="m-0 flex list-none flex-col gap-4 p-0">
                    {items.map((item) => (
                        <li key={item.id}>
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="truncate text-sm font-medium text-zinc-950">
                                        {item.product}
                                    </div>
                                    <div className="text-xs text-zinc-500">
                                        Usually on the {ordinalDay(item.dueDay)}
                                    </div>
                                </div>
                                <div className="shrink-0 text-right">
                                    <div className="text-sm text-zinc-950 tabular-nums">
                                        {item.lastAmount === null
                                            ? '—'
                                            : formatTaka(item.lastAmount)}
                                    </div>
                                    <div className="text-xs text-zinc-500">
                                        {item.lastAmount === null
                                            ? 'Not paid before'
                                            : 'Last time'}
                                    </div>
                                </div>
                            </div>
                            <div className="mt-2 flex gap-2">
                                <Button
                                    size="small"
                                    type="primary"
                                    onClick={() => setPaying(item)}
                                >
                                    Paid
                                </Button>
                                <SkipRecurringButton
                                    recurringId={item.id}
                                    name={item.product}
                                    month={month}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {paying && (
                <PayRecurringModal
                    recurringId={paying.id}
                    name={paying.product}
                    month={month}
                    lastAmount={paying.lastAmount}
                    onClose={() => setPaying(null)}
                />
            )}
        </Panel>
    )
}
