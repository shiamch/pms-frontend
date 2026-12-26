import type { Metadata } from 'next'
import { BudgetEditor } from '@/components/admin/expenses/budget/BudgetEditor'

export const metadata: Metadata = { title: 'Budget' }

const BudgetPage = () => <BudgetEditor />

export default BudgetPage
