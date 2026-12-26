'use client'

import { useMutation } from '@tanstack/react-query'
import { App, Button, Popconfirm } from 'antd'
import { skipRecurring } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatMonth } from '@/lib/admin/month'
import { useRefreshRecurring } from './recurring-queries'

/** "Not this month" with a confirmation. No expense is recorded. */
export const SkipRecurringButton = ({
    recurringId,
    name,
    month,
}: {
    recurringId: number
    name: string
    month: string
}) => {
    const { message } = App.useApp()
    const refresh = useRefreshRecurring()
    const mutation = useMutation({
        mutationFn: () => skipRecurring(recurringId, { month }),
        onSuccess: async () => {
            message.success(`${name} skipped for ${formatMonth(month)}`)
            await refresh()
        },
        onError: (err) => message.error(getErrorMessage(err)),
    })

    return (
        <Popconfirm
            title={`Skip ${name} for ${formatMonth(month)}?`}
            description="Nothing is recorded as spent. You can undo it from Recurring payments."
            okText="Skip"
            okButtonProps={{ loading: mutation.isPending }}
            onConfirm={() => mutation.mutateAsync().catch(() => undefined)}
        >
            <Button size="small">Skip</Button>
        </Popconfirm>
    )
}
