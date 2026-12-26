import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { StatCards } from '@/components/admin/StatCards'
import { BlogsList } from '@/components/admin/blogs/BlogsList'

export const metadata: Metadata = { title: 'Blogs' }

const BlogsPage = () => (
    <>
        <PageHeader page="blogs" />
        <StatCards />
        <BlogsList />
    </>
)

export default BlogsPage
