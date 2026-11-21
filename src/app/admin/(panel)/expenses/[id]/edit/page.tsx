import type { Metadata } from 'next'
import { ExpenseEditor } from '@/components/admin/expenses/ExpenseEditor'

export const metadata: Metadata = { title: 'Edit expense' }

const EditExpensePage = async ({ params }: PageProps<'/admin/expenses/[id]/edit'>) => {
    const { id } = await params
    return <ExpenseEditor id={Number(id)} />
}

export default EditExpensePage
