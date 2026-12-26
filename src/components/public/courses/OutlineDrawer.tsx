'use client'

import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'

// Tailwind's `lg` breakpoint, where the outline moves beside the lesson.
const WIDE_LAYOUT = '(min-width: 1024px)'

/** Phone-sized screens: a button that slides the course outline in from the left. */
export const OutlineDrawer = ({ children }: { children: ReactNode }) => {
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
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-100"
            >
                ☰ Course outline
            </button>
            <dialog
                ref={dialog}
                aria-label="Course outline"
                onClick={handleClick}
                className="m-0 h-dvh max-h-dvh w-80 max-w-[85vw] bg-background text-foreground backdrop:bg-black/40"
            >
                <div className="min-h-full p-4">
                    <button
                        type="button"
                        onClick={close}
                        className="mb-4 ml-auto block rounded-lg px-3 py-2 text-sm hover:bg-neutral-100"
                    >
                        Close ✕
                    </button>
                    {children}
                </div>
            </dialog>
        </div>
    )
}
