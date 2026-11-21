'use client'

import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Result, Spin } from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import { getExpense } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { ExpenseForm } from './ExpenseForm'
import { ExpensesPageHeader } from './ExpensesPageHeader'

const NotFound = () => (
    <Result
        status="404"
        title="Expense not found"
        extra={
            <Link href="/admin/expenses">
                <Button type="primary">Back to expenses</Button>
            </Link>
        }
    />
)

/** The "add expense" page (no `id`) or the edit page of one expense. */
export const ExpenseEditor = ({ id }: { id?: number }) => {
    const isEdit = id !== undefined
    const valid = !isEdit || (Number.isInteger(id) && id > 0)
    const query = useQuery({
        queryKey: ['expense', id],
        queryFn: () => getExpense(id as number),
        enabled: isEdit && valid,
        retry: (count, err) =>
            !(isAxiosError(err) && err.response?.status === 404) && count < 1,
    })

    const header = (
        <ExpensesPageHeader
            title={isEdit ? 'Edit expense' : 'Add expense'}
            subtitle={
                isEdit
                    ? 'Change the date, note or any item'
                    : 'One shopping trip or payment, with one or more items'
            }
        />
    )

    if (!isEdit)
        return (
            <>
                {header}
                <ExpenseForm />
            </>
        )
    if (!valid) return <NotFound />
    if (query.isError) {
        if (isAxiosError(query.error) && query.error.response?.status === 404)
            return <NotFound />
        return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
    }
    if (!query.data)
        return (
            <div className="flex justify-center py-12">
                <Spin />
            </div>
        )
    return (
        <>
            {header}
            <ExpenseForm key={query.data.id} expense={query.data} />
        </>
    )
}
