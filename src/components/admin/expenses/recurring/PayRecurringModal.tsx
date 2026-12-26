'use client'

import { useMutation } from '@tanstack/react-query'
import { App, Form, Input, InputNumber, Modal } from 'antd'
import { payRecurring } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatTaka, toPoisha, toTaka } from '@/lib/admin/money'
import { formatMonth, todayInAppTz } from '@/lib/admin/month'
import { useRefreshRecurring } from './recurring-queries'

interface Values {
    amount?: number
    spentOn: string
    note?: string
}

/**
 * Records a recurring payment for `month` with the real amount, which is
 * pre-filled with last time's amount. The payment date can be in a later
 * month (November's rent paid on 5 December).
 */
export const PayRecurringModal = ({
    recurringId,
    name,
    month,
    lastAmount,
    onClose,
}: {
    recurringId: number
    name: string
    month: string
    lastAmount: number | null
    onClose: () => void
}) => {
    const [form] = Form.useForm<Values>()
    const { message } = App.useApp()
    const refresh = useRefreshRecurring()

    const mutation = useMutation({
        mutationFn: (values: Values) =>
            payRecurring(recurringId, {
                month,
                spentOn: values.spentOn,
                lineTotal: toPoisha(values.amount ?? 0),
                note: values.note?.trim() || null,
            }),
        onSuccess: async ({ expense }) => {
            message.success(`${name} paid: ${formatTaka(expense.total)}`)
            await refresh()
            onClose()
        },
        onError: (err) => message.error(getErrorMessage(err)),
    })

    return (
        <Modal
            open
            title={`Pay ${name} for ${formatMonth(month)}`}
            okText="Mark as paid"
            onOk={() => form.submit()}
            onCancel={onClose}
            confirmLoading={mutation.isPending}
            destroyOnHidden
        >
            <Form<Values>
                form={form}
                layout="vertical"
                requiredMark={false}
                initialValues={{
                    amount: lastAmount === null ? undefined : toTaka(lastAmount),
                    spentOn: todayInAppTz(),
                    note: '',
                }}
                onFinish={(values) => mutation.mutate(values)}
            >
                <Form.Item
                    name="amount"
                    label="Amount paid"
                    extra={
                        lastAmount === null
                            ? undefined
                            : `Last time: ${formatTaka(lastAmount)}. Change it if this month was different.`
                    }
                    rules={[
                        { required: true, message: 'Enter the amount' },
                        {
                            validator: async (_, value?: number) => {
                                if (
                                    value !== undefined &&
                                    value !== null &&
                                    toPoisha(value) < 1
                                )
                                    throw new Error('Must be more than ৳0')
                            },
                        },
                    ]}
                >
                    <InputNumber autoFocus min={0} prefix="৳" className="!w-full" />
                </Form.Item>
                <Form.Item
                    name="spentOn"
                    label="Paid on"
                    rules={[{ required: true, message: 'Pick a date' }]}
                >
                    <Input type="date" max={todayInAppTz()} />
                </Form.Item>
                <Form.Item name="note" label="Note" rules={[{ max: 300 }]}>
                    <Input placeholder="Optional" maxLength={300} />
                </Form.Item>
            </Form>
        </Modal>
    )
}
