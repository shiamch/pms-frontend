import { SiteFooter } from '@/components/public/SiteFooter'
import { SiteHeader } from '@/components/public/SiteHeader'

/** Like the public layout, but wide enough for an outline beside the lesson. */
const ReaderLayout = ({ children }: LayoutProps<'/'>) => (
    <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <SiteFooter />
    </>
)

export default ReaderLayout
