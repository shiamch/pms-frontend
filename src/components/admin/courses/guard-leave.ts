import type { MouseEvent } from 'react'
import { confirmLeave } from '@/lib/admin/unsaved-store'

/** Opening a link in a new tab or window, or downloading it, leaves this page open. */
const staysHere = ({ metaKey, ctrlKey, shiftKey, altKey }: MouseEvent) =>
    metaKey || ctrlKey || shiftKey || altKey

/** Click handler for a link: stays on the page if the owner keeps unsaved changes. */
export const guardLeave = (event: MouseEvent) => {
    if (staysHere(event)) return
    if (!confirmLeave()) event.preventDefault()
}
