import Link from 'next/link'
import { env } from '@/lib/env'
import { AccountMenu } from './AccountMenu'

const linkClass = 'text-neutral-600 hover:text-neutral-900'

/** Top bar of the public site. The admin preview leaves the student's account out. */
export const SiteHeader = ({ account = true }: { account?: boolean }) => (
    <header className="border-b border-neutral-200">
        <nav className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
            <Link href="/" className="truncate text-lg font-semibold tracking-tight">
                {env.siteName}
            </Link>
            <div className="flex shrink-0 items-center gap-4">
                <Link href="/courses" className={linkClass}>
                    Courses
                </Link>
                <Link href="/blog" className={linkClass}>
                    Blog
                </Link>
                {account && <AccountMenu />}
            </div>
        </nav>
    </header>
)
