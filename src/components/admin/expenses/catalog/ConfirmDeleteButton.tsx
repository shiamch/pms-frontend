'use client'

import { DeleteOutlined } from '@ant-design/icons'
import { useMutation } from '@tanstack/react-query'
import { App, Button, Popconfirm } from 'antd'
import { getErrorMessage } from '@/lib/admin/errors'

/**
 * Icon delete button with a confirmation. A refused delete (e.g. 409 "in use,
 * hide it instead") shows the backend's message.
 */
export const ConfirmDeleteButton = ({
    name,
    onDelete,
    onDeleted,
}: {
    name: string
    onDelete: () => Promise<unknown>
    onDeleted: () => unknown
}) => {
    const { message } = App.useApp()
    const mutation = useMutation({
        mutationFn: onDelete,
        onSuccess: async () => {
            message.success(`“${name}” deleted`)
            await onDeleted()
        },
        onError: (err) => message.error(getErrorMessage(err), 6),
    })

    return (
        <Popconfirm
            title={`Delete “${name}”?`}
            description="Only possible while nothing uses it."
            okText="Delete"
            okButtonProps={{ danger: true, loading: mutation.isPending }}
            onConfirm={() => mutation.mutateAsync().catch(() => undefined)}
        >
            <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                aria-label={`Delete ${name}`}
            />
        </Popconfirm>
    )
}
