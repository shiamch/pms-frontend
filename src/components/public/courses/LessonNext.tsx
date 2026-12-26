import Link from 'next/link'
import type { ReactNode } from 'react'
import type { LessonNav } from '@/lib/course-nav'
import { Icon } from '../Icon'
import { primaryButton, secondaryButton } from '../styles'

/** The link that goes on: to the next lesson, or back to the course at the end. */
export const NextLink = ({ next, courseHref }: Omit<LessonNav, 'previous'>) =>
    next ? (
        <Link href={next.href} className={`${primaryButton} w-full sm:w-auto`}>
            পরের lesson
            <Icon name="arrow" />
        </Link>
    ) : (
        <Link href={courseHref} className={`${secondaryButton} w-full sm:w-auto`}>
            Course-এ ফিরে যান
        </Link>
    )

/** The row under a lesson: the previous lesson, and `children` to go on. */
export const LessonNext = ({
    nav: { previous, ...onward },
    children = <NextLink {...onward} />,
}: {
    nav: LessonNav
    children?: ReactNode
}) => (
    <nav
        aria-label="আগের ও পরের lesson"
        className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6"
    >
        {previous && (
            <Link
                href={previous.href}
                className="inline-flex min-h-12 max-w-full items-center gap-2 font-medium hover:text-brand"
            >
                <Icon name="back" />
                <span className="sr-only">আগের lesson:</span>
                <span className="min-w-0 break-words">{previous.title}</span>
            </Link>
        )}
        <div className="flex w-full flex-wrap items-center gap-3 sm:ml-auto sm:w-auto">
            {children}
        </div>
    </nav>
)
