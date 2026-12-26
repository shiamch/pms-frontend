'use client'

import { DeleteOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Form, Input, InputNumber, Select } from 'antd'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { createExpense, deleteExpense, updateExpense } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { formatTaka, toPoisha } from '@/lib/admin/money'
import { todayInAppTz } from '@/lib/admin/month'
import { useUnsavedChanges } from '@/lib/admin/use-unsaved-changes'
import type { Expense, Product } from '@/types/expense'
import { unitOptions } from './catalog/ProductFormModal'
import { ConfirmDeleteButton } from './catalog/ConfirmDeleteButton'
import {
    computedLineTotal,
    emptyItem,
    formTotal,
    knownProducts,
    toFormValues,
    toInput,
    type ExpenseFormValues,
    type ItemFormValues,
} from './expense-form-values'
import { ProductSelect } from './ProductSelect'

/** Back to the dashboard of the month the expense belongs to. */
const dashboardHref = (spentOn: string) => `/admin/expenses?month=${spentOn.slice(0, 7)}`

/** Every query that shows expense numbers. */
const EXPENSE_QUERY_KEYS = [['expense-dashboard'], ['expense-weekly'], ['expenses']]

/**
 * Add (no `expense`) or edit an expense: date, note and one or more lines.
 * Typing quantity and unit price fills the amount, which stays editable for
 * a bargained price.
 */
export const ExpenseForm = ({ expense }: { expense?: Expense }) => {
    const [form] = Form.useForm<ExpenseFormValues>()
    const { message } = App.useApp()
    const router = useRouter()
    const queryClient = useQueryClient()
    const [dirty, setDirty] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [initialValues] = useState(() => toFormValues(todayInAppTz(), expense))
    // Last values seen, to tell an amount the form filled in from one typed by hand.
    const previousItems = useRef<ItemFormValues[]>(initialValues.items)
    const items = Form.useWatch('items', form) as ItemFormValues[] | undefined
    useUnsavedChanges(dirty)

    const refresh = () =>
        Promise.all(
            EXPENSE_QUERY_KEYS.map((queryKey) =>
                queryClient.invalidateQueries({ queryKey }),
            ),
        )

    const mutation = useMutation({
        mutationFn: (values: ExpenseFormValues) =>
            expense
                ? updateExpense(expense.id, toInput(values))
                : createExpense(toInput(values)),
        onMutate: () => setError(null),
        onSuccess: async (saved) => {
            setDirty(false)
            message.success(
                expense ? 'Expense saved' : `Expense of ${formatTaka(saved.total)} added`,
            )
            queryClient.setQueryData(['expense', saved.id], saved)
            await refresh()
            router.push(dashboardHref(saved.spentOn))
        },
        onError: (err) => setError(getErrorMessage(err)),
    })

    /** Picking a product fills its default unit when the line has none yet. */
    const onProductPicked = (index: number, product: Product) => {
        const unit = form.getFieldValue(['items', index, 'unit'])
        if (!unit && product.defaultUnit)
            form.setFieldValue(['items', index, 'unit'], product.defaultUnit)
    }

    /**
     * Keeps each line's amount equal to quantity × unit price while the amount
     * is empty or still the value the form filled in. An amount typed by hand
     * (a bargained price) is left alone.
     */
    const syncAmounts = (all: ExpenseFormValues) => {
        setDirty(true)
        const current = all.items ?? []
        current.forEach((item, index) => {
            const previous = previousItems.current[index]
            const wasAuto =
                item?.lineTotal === undefined ||
                item.lineTotal === null ||
                item.lineTotal === computedLineTotal(previous)
            const next = computedLineTotal(item)
            if (wasAuto && next !== undefined && next !== item?.lineTotal)
                form.setFieldValue(['items', index, 'lineTotal'], next)
        })
        previousItems.current = form.getFieldValue('items') ?? current
    }

    return (
        <Form<ExpenseFormValues>
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={initialValues}
            onValuesChange={(_, all) => syncAmounts(all)}
            onFinish={(values) => mutation.mutate(values)}
            className="max-w-4xl"
        >
            {error && <Alert type="error" showIcon title={error} className="mb-4" />}
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-[200px_minmax(0,1fr)]">
                <Form.Item
                    name="spentOn"
                    label="Date"
                    rules={[{ required: true, message: 'Pick a date' }]}
                >
                    <Input type="date" max={todayInAppTz()} />
                </Form.Item>
                <Form.Item name="note" label="Note" rules={[{ max: 300 }]}>
                    <Input placeholder="e.g. কারওয়ান বাজার" maxLength={300} />
                </Form.Item>
            </div>

            <Form.List
                name="items"
                rules={[
                    {
                        validator: async (_, value: unknown[]) => {
                            if (!value || value.length === 0)
                                throw new Error('Add at least one item')
                        },
                    },
                ]}
            >
                {(fields, { add, remove }, { errors }) => (
                    <div className="flex flex-col gap-3">
                        {fields.map((field, index) => (
                            <div
                                key={field.key}
                                className="rounded-lg border border-zinc-200 bg-white p-3"
                            >
                                <div className="mb-2 flex items-center justify-between">
                                    <span className="text-xs font-medium text-zinc-500">
                                        Item {index + 1}
                                    </span>
                                    {fields.length > 1 && (
                                        <Button
                                            type="text"
                                            size="small"
                                            danger
                                            icon={<DeleteOutlined />}
                                            aria-label={`Remove item ${index + 1}`}
                                            onClick={() => remove(field.name)}
                                        />
                                    )}
                                </div>
                                <Form.Item name={[field.name, 'id']} hidden>
                                    <Input />
                                </Form.Item>
                                <div className="grid grid-cols-2 gap-x-3 md:grid-cols-[minmax(0,2fr)_90px_110px_120px_130px]">
                                    <Form.Item
                                        name={[field.name, 'productId']}
                                        label="Product"
                                        rules={[
                                            { required: true, message: 'Pick a product' },
                                        ]}
                                        className="col-span-2 md:col-span-1"
                                    >
                                        <ProductSelectField
                                            known={knownProducts(expense)}
                                            onPicked={(product) =>
                                                onProductPicked(index, product)
                                            }
                                        />
                                    </Form.Item>
                                    <Form.Item
                                        name={[field.name, 'quantity']}
                                        label="Qty"
                                    >
                                        <InputNumber
                                            min={0.001}
                                            max={9999999}
                                            step={1}
                                            className="!w-full"
                                        />
                                    </Form.Item>
                                    <Form.Item name={[field.name, 'unit']} label="Unit">
                                        <Select
                                            allowClear
                                            placeholder="—"
                                            options={unitOptions}
                                        />
                                    </Form.Item>
                                    <Form.Item
                                        name={[field.name, 'unitPrice']}
                                        label="Price / unit"
                                    >
                                        <InputNumber
                                            min={0}
                                            prefix="৳"
                                            className="!w-full"
                                        />
                                    </Form.Item>
                                    <Form.Item
                                        name={[field.name, 'lineTotal']}
                                        label="Amount paid"
                                        rules={[
                                            {
                                                required: true,
                                                message: 'Enter the amount',
                                            },
                                            {
                                                validator: async (_, value?: number) => {
                                                    if (
                                                        value !== undefined &&
                                                        value !== null &&
                                                        toPoisha(value) < 1
                                                    )
                                                        throw new Error(
                                                            'Must be more than ৳0',
                                                        )
                                                },
                                            },
                                        ]}
                                    >
                                        <InputNumber
                                            min={0}
                                            prefix="৳"
                                            className="!w-full"
                                        />
                                    </Form.Item>
                                </div>
                            </div>
                        ))}
                        <Form.ErrorList errors={errors} />
                        <Button
                            type="dashed"
                            icon={<PlusOutlined />}
                            onClick={() => add(emptyItem())}
                            block
                        >
                            Add another item
                        </Button>
                    </div>
                )}
            </Form.List>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
                <div className="text-sm text-zinc-500">
                    Total{' '}
                    <span className="ml-1 text-lg font-semibold text-zinc-950 tabular-nums">
                        {formatTaka(toPoisha(formTotal(items)))}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {expense && (
                        <ConfirmDeleteButton
                            name="this expense"
                            onDelete={() => deleteExpense(expense.id)}
                            onDeleted={async () => {
                                setDirty(false)
                                await refresh()
                                router.push(dashboardHref(expense.spentOn))
                            }}
                        />
                    )}
                    <Button onClick={() => router.back()}>Cancel</Button>
                    <Button
                        type="primary"
                        htmlType="submit"
                        icon={<SaveOutlined />}
                        loading={mutation.isPending}
                    >
                        {expense ? 'Save' : 'Add expense'}
                    </Button>
                </div>
            </div>
        </Form>
    )
}

/** Adapts ProductSelect to Form.Item's value/onChange and reports the picked product. */
const ProductSelectField = ({
    value,
    onChange,
    known,
    onPicked,
    id,
    'aria-invalid': invalid,
}: {
    value?: number
    onChange?: (id: number) => void
    known: Product[]
    onPicked: (product: Product) => void
    id?: string
    'aria-invalid'?: boolean
}) => (
    <ProductSelect
        id={id}
        value={value}
        known={known}
        status={invalid ? 'error' : undefined}
        onChange={(productId, product) => {
            onChange?.(productId)
            onPicked(product)
        }}
    />
)
