import { ArrowLeftOutlined } from '@ant-design/icons'
import Link from 'next/link'
import type { ReactNode } from 'react'

/** Title row of the expense sub-pages, with a link back to the dashboard. */
export const ExpensesPageHeader = ({
    title,
    subtitle,
    actions,
    backHref = '/admin/expenses',
    backLabel = 'Expenses',
}: {
    title: string
    subtitle: string
    actions?: ReactNode
    backHref?: string
    backLabel?: string
}) => (
    <div className="mb-6">
        <Link
            href={backHref}
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-950"
        >
            <ArrowLeftOutlined /> {backLabel}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                <h1 className="m-0 text-2xl font-semibold tracking-tight text-zinc-950">
                    {title}
                </h1>
                <p className="m-0 mt-1 text-sm text-zinc-500">{subtitle}</p>
            </div>
            {actions}
        </div>
    </div>
)
