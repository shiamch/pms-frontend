'use client'

import { useMutation } from '@tanstack/react-query'
import { App, Form, Input, Modal, Switch } from 'antd'
import { isAxiosError } from 'axios'
import { createCategory, updateCategory } from '@/lib/admin/expenses-api'
import { getErrorMessage, getFieldErrors } from '@/lib/admin/errors'
import type { ExpenseCategory } from '@/types/expense'
import { useRefreshCatalog } from './catalog-queries'

interface Values {
    name: string
    isActive: boolean
}

/**
 * Adds a category (no `category`) or edits one. Kept mounted only while open,
 * so the form always starts from the category's current values.
 */
export const CategoryFormModal = ({
    category,
    onClose,
}: {
    category?: ExpenseCategory
    onClose: () => void
}) => {
    const [form] = Form.useForm<Values>()
    const { message } = App.useApp()
    const refresh = useRefreshCatalog()

    const mutation = useMutation({
        mutationFn: (values: Values) =>
            category
                ? updateCategory(category.id, values)
                : createCategory({ name: values.name }),
        onSuccess: async (saved) => {
            message.success(category ? 'Category saved' : `“${saved.name}” added`)
            await refresh()
            onClose()
        },
        onError: (err) => {
            // A taken name (409) belongs next to the name field.
            if (isAxiosError(err) && err.response?.status === 409) {
                form.setFields([{ name: 'name', errors: [getErrorMessage(err)] }])
                return
            }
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
            title={category ? 'Edit category' : 'New category'}
            okText={category ? 'Save' : 'Add'}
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
                    name: category?.name ?? '',
                    isActive: category?.isActive ?? true,
                }}
                onFinish={(values) => mutation.mutate(values)}
            >
                <Form.Item
                    name="name"
                    label="Name"
                    rules={[
                        { required: true, whitespace: true, message: 'Name is required' },
                        { max: 50, message: 'At most 50 characters' },
                    ]}
                >
                    <Input autoFocus placeholder="e.g. বাজার" maxLength={50} />
                </Form.Item>
                {category && (
                    <Form.Item
                        name="isActive"
                        label="Show in pickers"
                        valuePropName="checked"
                        extra="Hidden categories keep their history but are not offered for new entries."
                    >
                        <Switch />
                    </Form.Item>
                )}
            </Form>
        </Modal>
    )
}
