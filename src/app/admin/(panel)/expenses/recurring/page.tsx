import type { Metadata } from 'next'
import { RecurringList } from '@/components/admin/expenses/recurring/RecurringList'

export const metadata: Metadata = { title: 'Recurring payments' }

const RecurringPage = () => <RecurringList />

export default RecurringPage
