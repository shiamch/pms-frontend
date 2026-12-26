import type { ReactNode } from 'react'

const WIDTHS = { wide: 'max-w-[1200px]', reading: 'max-w-[768px]' }

/** Centres content: as wide as the site, or as wide as a column of text. */
export const Container = ({
    size = 'wide',
    className = '',
    children,
}: {
    size?: keyof typeof WIDTHS
    className?: string
    children: ReactNode
}) => <div className={`mx-auto w-full px-6 ${WIDTHS[size]} ${className}`}>{children}</div>

/** The tinted band at the top of a page, as wide as the window. */
export const PageHeader = ({
    className = 'py-10 lg:py-14',
    children,
}: {
    className?: string
    children: ReactNode
}) => (
    <div className="bg-tint">
        <Container className={className}>{children}</Container>
    </div>
)
