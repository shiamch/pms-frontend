'use client'

import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { Icon } from '../Icon'

// Tailwind's `lg` breakpoint, where the outline moves beside the lesson.
const WIDE_LAYOUT = '(min-width: 1024px)'

/** Phone-sized screens: a bar that slides the course outline in from the left. */
export const OutlineDrawer = ({
    title,
    position,
    children,
}: {
    /** Title of the course. */
    title: string
    /** Where the reader is in it, like "২ / ৮". */
    position: string
    children: ReactNode
}) => {
    const dialog = useRef<HTMLDialogElement>(null)
    const close = () => dialog.current?.close()

    useLayoutEffect(() => {
        const element = dialog.current
        // The wide layout hides the drawer, but an open modal would keep the page inert.
        const wide = window.matchMedia(WIDE_LAYOUT)
        const closeWhenWide = ({ matches }: { matches: boolean }) => {
            if (matches) element?.close()
        }
        wide.addEventListener('change', closeWhenWide)
        // Pages you leave are only hidden (Activity), so an open drawer would stay open.
        return () => {
            wide.removeEventListener('change', closeWhenWide)
            element?.close()
        }
    }, [])

    // Close after picking a lesson, or on a click on the backdrop.
    const handleClick = ({ target }: MouseEvent<HTMLDialogElement>) => {
        if (target === dialog.current || (target as Element).closest('a')) close()
    }

    return (
        <div className="mb-6 lg:hidden">
            <button
                type="button"
                onClick={() => dialog.current?.showModal()}
                className="flex min-h-13 w-full items-center gap-3 rounded-xl border border-line-strong px-4 py-1 text-left font-semibold hover:bg-tint"
            >
                <Icon name="list" />
                <span className="sr-only">সব lesson:</span>
                <span className="min-w-0 flex-1 truncate">{title}</span>
                <span className="shrink-0 font-medium text-muted">{position}</span>
            </button>
            <dialog
                ref={dialog}
                aria-label="সব lesson"
                onClick={handleClick}
                className="m-0 h-dvh max-h-dvh w-80 max-w-[85vw] bg-white text-ink backdrop:bg-black/40"
            >
                <div className="min-h-full p-4">
                    <button
                        type="button"
                        onClick={close}
                        className="mb-3 ml-auto flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-base hover:bg-tint"
                    >
                        বন্ধ করুন
                        <Icon name="close" />
                    </button>
                    {children}
                </div>
            </dialog>
        </div>
    )
}
