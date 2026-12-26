'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { Alert, App, Button, Modal, Spin, Tag } from 'antd'
import Link from 'next/link'
import { getRecurring, undoSkip } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatMonth } from '@/lib/admin/month'
import { recurringKeys, useRefreshRecurring } from './recurring-queries'

/** The last 12 months of one recurring payment: paid or skipped, with undo for skips. */
export const RecurringHistoryModal = ({
    recurringId,
    name,
    onClose,
}: {
    recurringId: number
    name: string
    onClose: () => void
}) => {
    const { message } = App.useApp()
    const refresh = useRefreshRecurring()
    const query = useQuery({
        queryKey: recurringKeys.one(recurringId),
        queryFn: () => getRecurring(recurringId),
    })
    const undo = useMutation({
        mutationFn: (month: string) => undoSkip(recurringId, month),
        onSuccess: async (_, month) => {
            message.success(`${formatMonth(month)} is due again`)
            await refresh()
        },
        onError: (err) => message.error(getErrorMessage(err)),
    })

    const renderBody = () => {
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        if (query.isPending)
            return (
                <div className="flex justify-center py-6">
                    <Spin />
                </div>
            )
        const occurrences = query.data.occurrences ?? []
        if (occurrences.length === 0)
            return (
                <p className="m-0 text-sm text-zinc-500">Nothing paid or skipped yet.</p>
            )
        return (
            <ul className="m-0 flex list-none flex-col divide-y divide-zinc-100 p-0">
                {occurrences.map((o) => (
                    <li
                        key={o.id}
                        className="flex items-center justify-between gap-3 py-2"
                    >
                        <div className="min-w-0">
                            <div className="text-sm text-zinc-950">
                                {formatMonth(o.month)}
                            </div>
                            {o.note && (
                                <div className="truncate text-xs text-zinc-500">
                                    {o.note}
                                </div>
                            )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Tag color={o.status === 'paid' ? 'green' : undefined}>
                                {o.status === 'paid' ? 'Paid' : 'Skipped'}
                            </Tag>
                            {o.status === 'skipped' && (
                                <Button
                                    size="small"
                                    loading={undo.isPending && undo.variables === o.month}
                                    onClick={() => undo.mutate(o.month)}
                                >
                                    Undo skip
                                </Button>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        )
    }

    return (
        <Modal open title={`${name}: last 12 months`} footer={null} onCancel={onClose}>
            {renderBody()}
            <p className="mt-4 mb-0 text-xs text-zinc-500">
                To undo a payment, delete its expense from{' '}
                <Link href="/admin/expenses/list">All expenses</Link>.
            </p>
        </Modal>
    )
}
