import type { ReactNode } from 'react'
import { coverArt, type CoverArt } from '@/lib/cover-art'

const ART: Record<CoverArt, { background: string; drawing: ReactNode }> = {
    js: {
        background: 'bg-[#ffe27a]',
        drawing: (
            <path d="M19 8c-6 0-7 3-7 7v4c0 3-1 5-5 5 4 0 5 2 5 5v4c0 4 1 7 7 7M29 8c6 0 7 3 7 7v4c0 3 1 5 5 5-4 0-5 2-5 5v4c0 4-1 7-7 7" />
        ),
    },
    html: {
        background: 'bg-[#ffc9b5]',
        drawing: <path d="M16 13 5 24l11 11M32 13l11 11-11 11M27 8l-6 32" />,
    },
    react: {
        background: 'bg-[#bfe3ff]',
        drawing: (
            <path d="M17 6h14v10H17zM5 32h14v10H5zM29 32h14v10H29zM24 16v8M12 32v-8h24v8" />
        ),
    },
    ts: {
        background: 'bg-[#c9d3ff]',
        drawing: (
            <path d="M7 7h34v34H7zM14 20h12M20 20v14M35 22c-1-2-7-3-7 1 0 5 8 3 8 8 0 4-7 4-9 1" />
        ),
    },
    node: {
        background: 'bg-[#c3ebcf]',
        drawing: (
            <path d="M7 8h34v13H7zM7 27h34v13H7zM14 14.5h.1M14 33.5h.1M22 14.5h12M22 33.5h12" />
        ),
    },
    git: {
        background: 'bg-[#e3d3f7]',
        drawing: (
            <>
                <circle cx="14" cy="10" r="4" />
                <circle cx="14" cy="38" r="4" />
                <circle cx="34" cy="16" r="4" />
                <path d="M14 14v20M34 20c0 9-20 5-20 14" />
            </>
        ),
    },
    book: {
        background: 'bg-brand-soft',
        drawing: (
            <path d="M24 12c-6-4-12-4-16-3v29c4-1 10-1 16 3 6-4 12-4 16-3V9c-4-1-10-1-16 3zM24 12v29" />
        ),
    },
}

/** The course's picture, or a coloured drawing when it has none. Decorative. */
export const CourseCover = ({
    title,
    coverImageUrl,
    className = '',
}: {
    title: string
    coverImageUrl: string | null
    /** Decides the size; the picture fills it. */
    className?: string
}) => {
    if (coverImageUrl)
        return (
            // eslint-disable-next-line @next/next/no-img-element -- covers can be on any host
            <img
                src={coverImageUrl}
                alt=""
                loading="lazy"
                className={`object-cover ${className}`}
            />
        )
    const { background, drawing } = ART[coverArt(title)]
    return (
        <div aria-hidden className={`grid place-items-center ${background} ${className}`}>
            <svg
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-2/5 max-h-24"
            >
                {drawing}
            </svg>
        </div>
    )
}
