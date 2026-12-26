const numbers = new Intl.NumberFormat('bn')
const dates = new Intl.DateTimeFormat('bn', { dateStyle: 'long', timeZone: 'UTC' })

/** Writes a number in Bangla digits, like "৫৭". */
export const bnNumber = (value: number) => numbers.format(value)

/** Formats an ISO date string like "২০ ডিসেম্বর, ২০২৬". */
export const bnDate = (iso: string) => dates.format(new Date(iso))
