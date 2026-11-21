import type { Metadata } from 'next'
import { ExpenseList } from '@/components/admin/expenses/ExpenseList'

export const metadata: Metadata = { title: 'All expenses' }

const ExpenseListPage = () => <ExpenseList />

export default ExpenseListPage
