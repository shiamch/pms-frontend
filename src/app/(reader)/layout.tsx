import { SiteFooter } from '@/components/public/SiteFooter'
import { SiteFrame } from '@/components/public/SiteFrame'
import { SiteHeader } from '@/components/public/SiteHeader'
import { StudentProvider } from '@/lib/student/StudentProvider'

/** The lesson page. A group of its own, so the drawer and player state stay apart. */
const ReaderLayout = ({ children }: LayoutProps<'/'>) => (
    <StudentProvider>
        <SiteFrame>
            <SiteHeader />
            <main className="flex flex-1 flex-col">{children}</main>
            <SiteFooter />
        </SiteFrame>
    </StudentProvider>
)

export default ReaderLayout
