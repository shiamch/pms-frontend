import type { MouseEvent } from 'react'
import { confirmLeave } from '@/lib/admin/unsaved-store'

/** Click handler for a link: stays on the page if the owner keeps unsaved changes. */
export const guardLeave = (event: MouseEvent) => {
    if (!confirmLeave()) event.preventDefault()
}
