import type { Paginated } from '@/types/blog'
import type { TrashItem, TrashRef } from '@/types/course'
import { api } from './http'
import { refreshSite } from './refresh-site'

/** Lists what was moved to the trash, newest first. */
export const listTrash = (params: { currentPage: number; perPage: number }) =>
    api.get<Paginated<TrashItem>>('/admin/trash', { params }).then((res) => res.data)

/**
 * Brings items back with what went to the trash along with them. They go one by one:
 * each is put at the end, so this keeps their order. Stops at the first that fails.
 */
export const restoreTrash = async (items: TrashRef[]) => {
    try {
        for (const { type, id } of items)
            await api.post(`/admin/trash/${type}/${id}/restore`)
    } finally {
        // Also after a failure: the items before it are back.
        await refreshSite('courses')
    }
}

/** Deletes a trashed item for good, with student progress. */
export const deleteForever = ({ type, id }: TrashRef) =>
    api.delete(`/admin/trash/${type}/${id}`).then(() => undefined)
