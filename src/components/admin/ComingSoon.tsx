'use client'

import {
    ArrowLeftOutlined,
    CheckCircleFilled,
    PictureOutlined,
    RocketOutlined,
    SettingOutlined,
    UserOutlined,
} from '@ant-design/icons'
import { Button } from 'antd'
import Link from 'next/link'
import type { ReactNode } from 'react'
import content from '@/content/admin.json'

type ComingSoonKey = keyof typeof content.comingSoon.pages

const icons: Record<ComingSoonKey, ReactNode> = {
    media: <PictureOutlined />,
    users: <UserOutlined />,
    settings: <SettingOutlined />,
}

/** Placeholder for an admin section that is not built yet. Text comes from `src/content/admin.json`. */
export const ComingSoon = ({ page }: { page: ComingSoonKey }) => {
    const { badge, back } = content.comingSoon
    const { title, description, features } = content.comingSoon.pages[page]

    return (
        <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
            <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white px-6 py-10 text-center shadow-sm sm:px-10">
                {/* Soft dotted backdrop behind the icon. */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle,#e4e4e7_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
                />

                <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-950 text-3xl text-white shadow-lg">
                    {icons[page]}
                </div>

                <span className="relative mt-6 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                    <RocketOutlined />
                    {badge}
                </span>

                <h1 className="relative m-0 mt-4 text-2xl font-semibold tracking-tight text-zinc-950">
                    {title}
                </h1>
                <p className="relative mx-auto m-0 mt-2 max-w-sm text-sm text-zinc-500">
                    {description}
                </p>

                <ul className="relative mx-auto mt-6 flex max-w-xs list-none flex-col gap-2 p-0 text-left">
                    {features.map((feature) => (
                        <li
                            key={feature}
                            className="flex items-center gap-2.5 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700"
                        >
                            <CheckCircleFilled className="text-zinc-400" />
                            {feature}
                        </li>
                    ))}
                </ul>

                <Link href="/admin" className="relative mt-8 inline-block">
                    <Button icon={<ArrowLeftOutlined />}>{back}</Button>
                </Link>
            </div>
        </div>
    )
}
