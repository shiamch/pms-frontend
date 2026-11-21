'use client'

import { useMutation } from '@tanstack/react-query'
import { App, Form, Input, InputNumber, Modal, Switch } from 'antd'
import { createRecurring, updateRecurring } from '@/lib/admin/expenses-api'
import { getErrorMessage, getFieldErrors } from '@/lib/admin/errors'
import type { RecurringExpense } from '@/types/expense'
import { ProductSelect } from '../ProductSelect'
import { useRefreshRecurring } from './recurring-queries'

interface Values {
    productId?: number
    dueDay?: number
    note?: string
    isActive: boolean
}

/** Adds a monthly payment (no `recurring`) or edits one. */
export const RecurringFormModal = ({
    recurring,
    onClose,
}: {
    recurring?: RecurringExpense
    onClose: () => void
}) => {
    const [form] = Form.useForm<Values>()
    const { message } = App.useApp()
    const refresh = useRefreshRecurring()

    const mutation = useMutation({
        mutationFn: (values: Values) => {
            const body = {
                productId: values.productId as number,
                dueDay: values.dueDay as number,
                note: values.note?.trim() || null,
                isActive: values.isActive,
            }
            return recurring ? updateRecurring(recurring.id, body) : createRecurring(body)
        },
        onSuccess: async () => {
            message.success(recurring ? 'Saved' : 'Monthly payment added')
            await refresh()
            onClose()
        },
        onError: (err) => {
            const fieldErrors = getFieldErrors(err)
            if (fieldErrors.length > 0)
                return form.setFields(
                    fieldErrors.map(({ name, errors }) => ({
                        name: name as keyof Values,
                        errors,
                    })),
                )
            message.error(getErrorMessage(err))
        },
    })

    return (
        <Modal
            open
            title={recurring ? 'Edit monthly payment' : 'New monthly payment'}
            okText={recurring ? 'Save' : 'Add'}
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
                    productId: recurring?.productId,
                    dueDay: recurring?.dueDay,
                    note: recurring?.note ?? '',
                    isActive: recurring?.isActive ?? true,
                }}
                onFinish={(values) => mutation.mutate(values)}
            >
                <Form.Item
                    name="productId"
                    label="What is paid"
                    extra="Usually a product like বাসা ভাড়া or বিদ্যুৎ বিল."
                    rules={[{ required: true, message: 'Pick a product' }]}
                >
                    <ProductSelect
                        known={recurring?.product ? [recurring.product] : []}
                    />
                </Form.Item>
                <Form.Item
                    name="dueDay"
                    label="Usually paid on day"
                    rules={[{ required: true, message: 'Enter a day from 1 to 31' }]}
                >
                    <InputNumber min={1} max={31} precision={0} className="!w-32" />
                </Form.Item>
                <Form.Item name="note" label="Note" rules={[{ max: 200 }]}>
                    <Input placeholder="Optional" maxLength={200} />
                </Form.Item>
                <Form.Item
                    name="isActive"
                    label="Active"
                    valuePropName="checked"
                    extra="Turn off for a long break, e.g. months in the village. It stops showing as due."
                >
                    <Switch />
                </Form.Item>
            </Form>
        </Modal>
    )
}
