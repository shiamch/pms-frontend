import Link from 'next/link'
import { env } from '@/lib/env'
import { AccountMenu } from './AccountMenu'
import { Container } from './Container'

const linkClass = 'py-2.5 font-medium hover:text-brand'

/** Top bar of the public site. The admin preview leaves the student's account out. */
export const SiteHeader = ({ account = true }: { account?: boolean }) => (
    <header className="border-b border-line bg-white">
        <Container>
            <nav aria-label="প্রধান" className="flex min-h-19 items-center gap-3 sm:gap-7">
                <Link
                    href="/"
                    className="mr-auto truncate font-bold tracking-tight hover:text-brand sm:text-xl"
                >
                    {env.siteName}
                </Link>
                <Link href="/courses" className={linkClass}>
                    কোর্স
                </Link>
                <Link href="/blog" className={linkClass}>
                    ব্লগ
                </Link>
                {account && <AccountMenu />}
            </nav>
        </Container>
    </header>
)
