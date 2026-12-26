import { SiteFooter } from '@/components/public/SiteFooter'
import { SiteHeader } from '@/components/public/SiteHeader'
import { StudentProvider } from '@/lib/student/StudentProvider'

const PublicLayout = ({ children }: LayoutProps<'/'>) => (
    <StudentProvider>
        <SiteHeader />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">{children}</main>
        <SiteFooter />
    </StudentProvider>
)

export default PublicLayout
