import Link from 'next/link'
import { env } from '@/lib/env'

/** Bottom bar of the public site. */
export const SiteFooter = () => (
    <footer className="mt-auto border-t border-neutral-200">
        <div className="mx-auto flex max-w-3xl justify-between gap-4 px-4 py-6 text-sm text-neutral-500">
            <p>© {env.siteName}</p>
            <Link href="/privacy" className="hover:text-neutral-900">
                Privacy
            </Link>
        </div>
    </footer>
)
