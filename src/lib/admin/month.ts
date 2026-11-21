/**
 * The owner's time zone. Must match the backend's `APP_TIMEZONE`, so that
 * "this month" means the same month on both sides.
 */
export const APP_TIMEZONE = 'Asia/Dhaka'

/** A month written as `YYYY-MM`. */
export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

/** Today as `YYYY-MM-DD` in the app time zone. */
export const todayInAppTz = (now: Date = new Date()) =>
    // en-CA formats dates as YYYY-MM-DD.
    new Intl.DateTimeFormat('en-CA', {
        timeZone: APP_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now)

/** The current month as `YYYY-MM` in the app time zone. */
export const currentMonth = (now: Date = new Date()) => todayInAppTz(now).slice(0, 7)

/** Moves a `YYYY-MM` month by `delta` months, e.g. `shiftMonth('2026-01', -1)` -> `2025-12`. */
export const shiftMonth = (month: string, delta: number) => {
    const [year, mon] = month.split('-').map(Number) as [number, number]
    const date = new Date(Date.UTC(year, mon - 1 + delta, 1))
    return date.toISOString().slice(0, 7)
}

const monthFormatter = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
})

/** "November 2026" for `2026-11`. */
export const formatMonth = (month: string) =>
    monthFormatter.format(new Date(`${month}-01T00:00:00Z`))

const dayFormatter = new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
})

/** "Nov 3" for `2026-11-03`. The date is read as a calendar day, not a moment. */
export const formatDay = (date: string) =>
    dayFormatter.format(new Date(`${date}T00:00:00Z`))

const ORDINAL_SUFFIX: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' }

/** "1st", "2nd", "3rd", "11th", "22nd" ... for a day of the month. */
export const ordinalDay = (day: number) => {
    const teen = day % 100 >= 11 && day % 100 <= 13
    const suffix = teen ? 'th' : (ORDINAL_SUFFIX[day % 10] ?? 'th')
    return `${day}${suffix}`
}
