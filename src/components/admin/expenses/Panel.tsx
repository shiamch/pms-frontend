import type { ReactNode } from 'react'

/** Bordered section with a small title row, used by every expense dashboard block. */
export const Panel = ({
    title,
    extra,
    children,
}: {
    title: string
    extra?: ReactNode
    children: ReactNode
}) => (
    <section
        aria-label={title}
        className="min-w-0 rounded-lg border border-zinc-200 bg-white"
    >
        <header className="flex min-h-12 items-center justify-between gap-3 border-b border-zinc-200 px-4 py-2.5">
            <h2 className="m-0 text-sm font-semibold text-zinc-950">{title}</h2>
            {extra}
        </header>
        <div className="p-4">{children}</div>
    </section>
)
