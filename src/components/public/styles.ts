const button =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] px-5 font-semibold disabled:opacity-60'

/** The one main action of a page or form. */
export const primaryButton = `${button} bg-brand text-white enabled:hover:bg-brand-dark [a&]:hover:bg-brand-dark`

/** Any other action that needs a button. */
export const secondaryButton = `${button} border border-line-strong bg-white enabled:hover:bg-tint [a&]:hover:bg-tint`

/** A link inside or right after a sentence. */
export const textLink =
    'font-semibold text-brand-dark underline underline-offset-4 hover:text-brand'

/** A small link that leads back to a list. */
export const backLink =
    'inline-flex min-h-11 items-center gap-2 text-base text-brand-dark hover:underline'
