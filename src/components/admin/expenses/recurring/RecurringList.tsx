'use client'

import { EditOutlined, HistoryOutlined, PlusOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Spin, Tag } from 'antd'
import { useState } from 'react'
import { deleteRecurring, listRecurring } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatTaka } from '@/lib/admin/money'
import { ordinalDay } from '@/lib/admin/month'
import type { RecurringExpense } from '@/types/expense'
import { ConfirmDeleteButton } from '../catalog/ConfirmDeleteButton'
import { ExpensesPageHeader } from '../ExpensesPageHeader'
import { recurringKeys, useRefreshRecurring } from './recurring-queries'
import { RecurringFormModal } from './RecurringFormModal'
import { RecurringHistoryModal } from './RecurringHistoryModal'

/** `undefined` = closed, `null` = adding, an item = editing it. */
type Editing = RecurringExpense | null | undefined

const productName = (r: RecurringExpense) => r.product?.name ?? `#${r.productId}`

/** Monthly payments (rent, bills): add, edit, pause, see history, delete. */
export const RecurringList = () => {
    const [editing, setEditing] = useState<Editing>(undefined)
    const [history, setHistory] = useState<RecurringExpense | null>(null)
    const refresh = useRefreshRecurring()
    const query = useQuery({ queryKey: recurringKeys.list, queryFn: listRecurring })

    const renderBody = () => {
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        if (query.isPending)
            return (
                <div className="flex justify-center py-12">
                    <Spin />
                </div>
            )
        if (query.data.length === 0)
            return (
                <div className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
                    No monthly payments yet. Add rent, electricity, internet…
                </div>
            )
        return (
            <ul className="m-0 list-none divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200 bg-white p-0">
                {query.data.map((r) => (
                    <li
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span
                                    className={`truncate text-sm font-medium ${r.isActive ? 'text-zinc-950' : 'text-zinc-400'}`}
                                >
                                    {productName(r)}
                                </span>
                                {!r.isActive && <Tag>Paused</Tag>}
                            </div>
                            <div className="text-xs text-zinc-500">
                                Every month on the {ordinalDay(r.dueDay)}
                                {r.lastAmount !== null &&
                                    ` · last paid ${formatTaka(r.lastAmount)}`}
                                {r.note && ` · ${r.note}`}
                            </div>
                        </div>
                        <span className="flex shrink-0 items-center">
                            <Button
                                type="text"
                                size="small"
                                icon={<HistoryOutlined />}
                                aria-label={`History of ${productName(r)}`}
                                onClick={() => setHistory(r)}
                            />
                            <Button
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                aria-label={`Edit ${productName(r)}`}
                                onClick={() => setEditing(r)}
                            />
                            <ConfirmDeleteButton
                                name={productName(r)}
                                onDelete={() => deleteRecurring(r.id)}
                                onDeleted={refresh}
                            />
                        </span>
                    </li>
                ))}
            </ul>
        )
    }

    return (
        <>
            <ExpensesPageHeader
                title="Recurring payments"
                subtitle="Monthly costs like rent and bills. Each month you mark them paid or skipped."
                actions={
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => setEditing(null)}
                    >
                        Add monthly payment
                    </Button>
                }
            />
            {renderBody()}
            {editing !== undefined && (
                <RecurringFormModal
                    recurring={editing ?? undefined}
                    onClose={() => setEditing(undefined)}
                />
            )}
            {history && (
                <RecurringHistoryModal
                    recurringId={history.id}
                    name={productName(history)}
                    onClose={() => setHistory(null)}
                />
            )}
        </>
    )
}
