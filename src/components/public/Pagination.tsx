import Link from 'next/link'
import { bnNumber } from '@/lib/bangla'
import { Icon } from './Icon'
import { secondaryButton } from './styles'

const pageHref = (basePath: string, page: number, q?: string) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (page > 1) params.set('page', String(page))
    const query = params.toString()
    return query ? `${basePath}?${query}` : basePath
}

/** Previous / next links for a newest-first list. Hidden when there is one page. */
export const Pagination = ({
    page,
    totalPages,
    q,
    basePath,
}: {
    page: number
    totalPages: number
    q?: string
    basePath: string
}) => {
    if (totalPages <= 1) return null
    return (
        <nav
            aria-label="পাতা"
            className="flex items-center justify-between gap-3 border-t border-line pt-6"
        >
            {page > 1 ? (
                <Link href={pageHref(basePath, page - 1, q)} className={secondaryButton}>
                    <Icon name="back" />
                    নতুনগুলো
                </Link>
            ) : (
                <span className="hidden sm:block" />
            )}
            <span className="text-base text-muted">
                পাতা {bnNumber(page)} / {bnNumber(totalPages)}
            </span>
            {page < totalPages ? (
                <Link href={pageHref(basePath, page + 1, q)} className={secondaryButton}>
                    পুরোনোগুলো
                    <Icon name="arrow" />
                </Link>
            ) : (
                <span className="hidden sm:block" />
            )}
        </nav>
    )
}
