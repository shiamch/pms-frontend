import type { ReactNode } from 'react'

const SHAPES = {
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    back: <path d="M19 12H5M11 6l-6 6 6 6" />,
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    list: <path d="M5 6h14M5 11h14M5 16h9" />,
    search: (
        <>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
        </>
    ),
} satisfies Record<string, ReactNode>

/** A line drawing next to text. Decorative: the text must say it all. */
export const Icon = ({
    name,
    className = 'size-5',
}: {
    name: keyof typeof SHAPES
    className?: string
}) => (
    <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`shrink-0 ${className}`}
    >
        {SHAPES[name]}
    </svg>
)
