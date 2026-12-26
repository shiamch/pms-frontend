import Link from 'next/link'
import { env } from '@/lib/env'
import { Container } from './Container'

/** Bottom bar of the public site. */
export const SiteFooter = () => (
    <footer className="mt-auto border-t border-line text-base text-muted">
        <Container className="flex flex-wrap justify-between gap-x-6 gap-y-2 py-6">
            <p>{env.siteName}</p>
            <Link href="/privacy" className="hover:text-brand">
                Privacy
            </Link>
        </Container>
    </footer>
)
