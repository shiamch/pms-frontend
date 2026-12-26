'use client'

import { Alert, Button, Result, Spin } from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { Container } from '@/components/public/Container'
import { SiteFrame } from '@/components/public/SiteFrame'
import { SiteHeader } from '@/components/public/SiteHeader'
import { getErrorMessage } from '@/lib/admin/errors'
import './preview.css'

const VISITOR = '?view=visitor'

/** The part of the address that keeps the chosen view on the next preview page. */
export const useVisitorView = () => {
    const visitor = useSearchParams().get('view') === 'visitor'
    return { visitor, search: visitor ? VISITOR : '' }
}

/** True for an address that names a stored item. */
export const isId = (value: number) => Number.isInteger(value) && value > 0

const statusOf = (err: unknown) => (isAxiosError(err) ? err.response?.status : undefined)

/** Retries once, but not when the item does not exist or nobody is logged in. */
export const retryPreview = (count: number, err: unknown) =>
    ![401, 404].includes(statusOf(err) ?? 0) && count < 1

const ViewLink = ({
    href,
    current,
    children,
}: {
    href: string
    current: boolean
    children: ReactNode
}) => (
    <Link
        href={href}
        replace
        scroll={false}
        aria-current={current ? 'true' : undefined}
        className="rounded-md px-3 py-1 text-white/80 hover:text-white aria-[current=true]:bg-white aria-[current=true]:text-neutral-900"
    >
        {children}
    </Link>
)

/** The bar that tells a preview from the real page, above the site's own header. */
export const PreviewFrame = ({
    editHref,
    children,
}: {
    editHref: string
    children: ReactNode
}) => {
    const pathname = usePathname()
    const { visitor } = useVisitorView()
    return (
        <div className="site-preview flex min-h-screen flex-col">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-neutral-900 px-4 py-2 text-sm text-white">
                <strong>Preview</strong>
                <nav aria-label="Preview as" className="flex flex-wrap gap-1">
                    <ViewLink href={pathname} current={!visitor}>
                        With drafts
                    </ViewLink>
                    <ViewLink href={`${pathname}${VISITOR}`} current={visitor}>
                        As visitors see it now
                    </ViewLink>
                </nav>
                <Link href={editHref} className="text-white underline sm:ml-auto">
                    Back to editing
                </Link>
            </div>
            <SiteFrame>
                {/* Only for the look: its links would leave the preview. */}
                <div inert>
                    <SiteHeader account={false} />
                </div>
                <main className="flex flex-1 flex-col">{children}</main>
            </SiteFrame>
        </div>
    )
}

/** Shown instead of a page that visitors cannot open. */
export const NotPublic = () => (
    <Container className="py-10">
        <p>Visitors can&apos;t see this yet.</p>
    </Container>
)

/** Shown when the address leads to nothing. */
export const PreviewNotFound = () => (
    <Result
        status="404"
        title="Nothing to preview here"
        extra={
            <Link href="/admin/courses">
                <Button type="primary">Back to courses</Button>
            </Link>
        }
    />
)

/** Loading and error states of a preview. Without a login it goes to the login page. */
export const PreviewPending = ({
    error,
    onRetry,
}: {
    error: unknown
    onRetry: () => void
}) => {
    const router = useRouter()
    const pathname = usePathname()
    const loggedOut = statusOf(error) === 401
    useEffect(() => {
        if (loggedOut)
            router.replace(`/admin/login?returnTo=${encodeURIComponent(pathname)}`)
    }, [loggedOut, router, pathname])

    if (statusOf(error) === 404) return <PreviewNotFound />
    if (!error || loggedOut)
        return (
            <div className="flex justify-center py-12">
                <Spin />
            </div>
        )
    return (
        <Alert
            type="error"
            showIcon
            title={getErrorMessage(error)}
            action={<Button onClick={onRetry}>Retry</Button>}
        />
    )
}
