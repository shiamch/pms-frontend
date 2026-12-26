import type { Metadata } from 'next'
import { ExpenseEditor } from '@/components/admin/expenses/ExpenseEditor'

export const metadata: Metadata = { title: 'Add expense' }

const NewExpensePage = () => <ExpenseEditor />

export default NewExpensePage
