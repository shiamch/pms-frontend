import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { RecentPosts } from '@/components/admin/RecentPosts'
import { StatCards } from '@/components/admin/StatCards'

export const metadata: Metadata = { title: 'Dashboard' }

const DashboardPage = () => (
    <>
        <PageHeader page="dashboard" />
        <StatCards />
        <RecentPosts />
    </>
)

export default DashboardPage
