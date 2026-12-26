'use client'

import { PlusOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import Link from 'next/link'
import content from '@/content/admin.json'

type PageKey = keyof typeof content.pages

/** Page title, subtitle and primary action, read from `src/content/admin.json`. */
export const PageHeader = ({ page }: { page: PageKey }) => {
    const { title, subtitle, action } = content.pages[page]
    return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                <h1 className="m-0 text-2xl font-semibold tracking-tight text-zinc-950">
                    {title}
                </h1>
                <p className="m-0 mt-1 text-sm text-zinc-500">{subtitle}</p>
            </div>
            <Link href={action.href}>
                <Button type="primary" icon={<PlusOutlined />}>
                    {action.label}
                </Button>
            </Link>
        </div>
    )
}
