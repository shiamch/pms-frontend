'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { App, Form, Input, Modal, Select, Switch } from 'antd'
import { isAxiosError } from 'axios'
import { createProduct, listCategories, updateProduct } from '@/lib/admin/expenses-api'
import { getErrorMessage, getFieldErrors } from '@/lib/admin/errors'
import { UNITS, type Product, type Unit } from '@/types/expense'
import { catalogKeys, useRefreshCatalog } from './catalog-queries'

interface Values {
    name: string
    categoryId?: number
    defaultUnit?: Unit | null
    isActive: boolean
}

/** Unit picker options, shared with the expense form. */
export const unitOptions = UNITS.map((unit) => ({ value: unit, label: unit }))

/**
 * Adds a product (no `product`) or edits one. `onSaved` gets the saved
 * product, so another form can select a product it just created.
 */
export const ProductFormModal = ({
    product,
    initialName,
    onClose,
    onSaved,
}: {
    product?: Product
    /** Pre-filled name when adding, e.g. what was typed in a search box. */
    initialName?: string
    onClose: () => void
    onSaved?: (product: Product) => void
}) => {
    const [form] = Form.useForm<Values>()
    const { message } = App.useApp()
    const refresh = useRefreshCatalog()
    const categories = useQuery({
        queryKey: catalogKeys.categories,
        queryFn: () => listCategories(),
    })

    // Hidden categories are not offered, except the one the product already has.
    const categoryOptions = (categories.data ?? [])
        .filter((c) => c.isActive || c.id === product?.categoryId)
        .map((c) => ({ value: c.id, label: c.name }))

    const mutation = useMutation({
        mutationFn: ({ categoryId, ...values }: Values) => {
            const body = {
                ...values,
                categoryId: categoryId as number,
                defaultUnit: values.defaultUnit ?? null,
            }
            return product
                ? updateProduct(product.id, body)
                : createProduct({ ...body, isActive: undefined })
        },
        onSuccess: async (saved) => {
            message.success(product ? 'Product saved' : `“${saved.name}” added`)
            await refresh()
            onSaved?.(saved)
            onClose()
        },
        onError: (err) => {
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
            title={product ? 'Edit product' : 'New product'}
            okText={product ? 'Save' : 'Add'}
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
                    name: product?.name ?? initialName ?? '',
                    categoryId: product?.categoryId,
                    defaultUnit: product?.defaultUnit ?? undefined,
                    isActive: product?.isActive ?? true,
                }}
                onFinish={(values) => mutation.mutate(values)}
            >
                <Form.Item
                    name="name"
                    label="Name"
                    rules={[
                        { required: true, whitespace: true, message: 'Name is required' },
                        { max: 100, message: 'At most 100 characters' },
                    ]}
                >
                    <Input autoFocus placeholder="e.g. চাল, বাসা ভাড়া" maxLength={100} />
                </Form.Item>
                <Form.Item
                    name="categoryId"
                    label="Category"
                    rules={[{ required: true, message: 'Pick a category' }]}
                >
                    <Select
                        placeholder="Pick a category"
                        options={categoryOptions}
                        loading={categories.isPending}
                        showSearch={{ optionFilterProp: 'label' }}
                        notFoundContent="Add a category first"
                    />
                </Form.Item>
                <Form.Item
                    name="defaultUnit"
                    label="Default unit"
                    extra="Pre-filled when you add this product to an expense. Leave empty for rent, bills and fares."
                >
                    <Select allowClear placeholder="No unit" options={unitOptions} />
                </Form.Item>
                {product && (
                    <Form.Item
                        name="isActive"
                        label="Show in pickers"
                        valuePropName="checked"
                        extra="Hidden products keep their history but are not suggested for new expenses."
                    >
                        <Switch />
                    </Form.Item>
                )}
            </Form>
        </Modal>
    )
}
