'use client'

import { useLayoutEffect, useRef } from 'react'

/** Whether a click opens another page here, not in a new tab. */
const isLeaving = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false
    const link = event.target instanceof Element && event.target.closest('a[href]')
    return Boolean(link) && (link as HTMLAnchorElement).target !== '_blank'
}

/**
 * For work that ends with going to another page. Call the result when the work
 * starts; what it returns tells later whether the person is still waiting for
 * it. They are not once they left the page or pressed a link: a page that was
 * left is only hidden, and a slow answer must not pull them away.
 */
export const useStillHere = () => {
    const moves = useRef(0)

    useLayoutEffect(() => {
        const leave = () => {
            moves.current += 1
        }
        const handleClick = (event: MouseEvent) => {
            if (isLeaving(event)) leave()
        }
        document.addEventListener('click', handleClick, true)
        window.addEventListener('popstate', leave)
        return () => {
            leave()
            document.removeEventListener('click', handleClick, true)
            window.removeEventListener('popstate', leave)
        }
    }, [])

    return () => {
        const start = moves.current
        return () => moves.current === start
    }
}
