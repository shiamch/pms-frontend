import type { Metadata } from 'next'
import { ExpenseCatalog } from '@/components/admin/expenses/catalog/ExpenseCatalog'

export const metadata: Metadata = { title: 'Categories & products' }

const ExpenseCatalogPage = () => <ExpenseCatalog />

export default ExpenseCatalogPage
