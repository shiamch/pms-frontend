import type { Metadata } from 'next'
import { ExpenseDashboard } from '@/components/admin/expenses/ExpenseDashboard'

export const metadata: Metadata = { title: 'Expenses' }

const ExpensesPage = () => <ExpenseDashboard />

export default ExpensesPage
