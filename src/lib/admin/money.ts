// en-IN groups digits the way they are written in Bangladesh: 15,00,000.
const formatter = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
})

/**
 * Formats an amount of poisha as taka, e.g. `1250050` -> "৳12,500.5" and
 * `150000000` -> "৳15,00,000". Negative amounts get a leading minus.
 */
export const formatTaka = (poisha: number) => {
    const sign = poisha < 0 ? '-' : ''
    return `${sign}৳${formatter.format(Math.abs(poisha) / 100)}`
}

/** Taka typed in a form (e.g. 125.5) to poisha for the API (12550). */
export const toPoisha = (taka: number) => Math.round(taka * 100)

/** Poisha from the API to taka for a form field. */
export const toTaka = (poisha: number) => poisha / 100
