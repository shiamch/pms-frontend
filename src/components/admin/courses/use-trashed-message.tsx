'use client'

import { useQueryClient } from '@tanstack/react-query'
import { App, Button } from 'antd'
import { getErrorMessage } from '@/lib/admin/errors'
import { restoreTrash } from '@/lib/admin/trash-api'
import type { TrashRef } from '@/types/course'

const KEY = 'trashed'
const SECONDS = 8
const PARTLY = ' Some items may still be in the trash.'

/** Reloads the course pages and the trash after something moved between them. */
export const useReloadCourses = () => {
    const queryClient = useQueryClient()
    return () =>
        Promise.all(
            ['course', 'courses', 'lesson', 'trash'].map((key) =>
                queryClient.invalidateQueries({ queryKey: [key] }),
            ),
        )
}

/** Says that items were moved to the trash, with a button that brings them back. */
export const useTrashedMessage = () => {
    const { message } = App.useApp()
    const reload = useReloadCourses()

    const undo = async (items: TrashRef[]) => {
        message.loading({ key: KEY, content: 'Restoring…', duration: 0 })
        try {
            await restoreTrash(items)
            message.success({ key: KEY, content: 'Restored' })
        } catch (err) {
            message.error({
                key: KEY,
                content: `${getErrorMessage(err)}${items.length > 1 ? PARTLY : ''}`,
            })
        }
        await reload()
    }

    return (text: string, items: TrashRef[]) =>
        message.success({
            key: KEY,
            duration: SECONDS,
            content: (
                <>
                    {text}
                    <Button
                        type="link"
                        size="small"
                        className="!underline"
                        onClick={() => undo(items)}
                    >
                        Undo
                    </Button>
                </>
            ),
        })
}
