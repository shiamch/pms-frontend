'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { currentMonth, MONTH_PATTERN } from '@/lib/admin/month'

/**
 * The `?month=YYYY-MM` of the current page (this month when missing or bad)
 * and a setter that writes it back to the URL, so reloads keep the month.
 */
export const useMonthParam = () => {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const fromUrl = searchParams.get('month') ?? ''
    const month = MONTH_PATTERN.test(fromUrl) ? fromUrl : currentMonth()

    const setMonth = (next: string) => {
        // This month is the default, so it does not need to be in the URL.
        const href = next === currentMonth() ? pathname : `${pathname}?month=${next}`
        router.replace(href, { scroll: false })
    }

    return [month, setMonth] as const
}
