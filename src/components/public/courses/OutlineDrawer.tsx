'use client'

import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'

/** Phone-sized screens: a button that slides the course outline in from the left. */
export const OutlineDrawer = ({ children }: { children: ReactNode }) => {
    const dialog = useRef<HTMLDialogElement>(null)
    const close = () => dialog.current?.close()

    // Pages you leave are only hidden (Activity), so an open drawer would stay open.
    useLayoutEffect(() => {
        const element = dialog.current
        return () => element?.close()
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
