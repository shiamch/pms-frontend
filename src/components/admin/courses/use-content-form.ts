'use client'

import { useMutation } from '@tanstack/react-query'
import { App, type FormInstance } from 'antd'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { getErrorMessage, getFieldErrors } from '@/lib/admin/errors'
import { useUnsavedChanges } from '@/lib/admin/use-unsaved-changes'
import type { PublishStatus } from '@/types/course'

const slugNotice = (typed: string, saved: string) =>
    typed && typed !== saved
        ? `Saved with slug “${saved}” because “${typed}” was taken.`
        : null

/** Server values for the fields that were not edited while the save was running. */
const untouched = <Values extends object>(
    server: Partial<Values>,
    submitted: Values,
    current: Values,
) =>
    Object.fromEntries(
        Object.entries(server).filter(
            ([name]) => current[name as keyof Values] === submitted[name as keyof Values],
        ),
    )

interface ContentFormOptions<Values, Item, Body> {
    form: FormInstance<Values>
    /** The item being edited; leave out to create one. */
    initial?: Item
    label: 'Course' | 'Lesson'
    create: (values: Values) => Promise<Item>
    /** Only the fields that differ from the saved item. */
    changes: (values: Values, saved: Item) => Body
    update: (id: number, body: Body) => Promise<Item>
    /** Form values the server may have changed while saving. */
    synced: (result: Item) => Partial<Values>
    /** Refreshes cached data after a save. */
    cache: (result: Item) => Promise<unknown>
    editHref: (result: Item) => string
}

/** Saving, errors, slug lock and the unsaved flag of a course or lesson form. */
export const useContentForm = <
    Values extends { slug: string },
    Item extends { id: number; slug: string; status: PublishStatus },
    Body extends object,
>({
    form,
    initial,
    label,
    create,
    changes,
    update,
    synced,
    cache,
    editHref,
}: ContentFormOptions<Values, Item, Body>) => {
    const { message, modal } = App.useApp()
    const router = useRouter()
    const [saved, setSaved] = useState<Item | undefined>(initial)
    const [dirty, setDirty] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [notice, setNotice] = useState<string | null>(null)
    const [slugUnlocked, setSlugUnlocked] = useState(false)
    useUnsavedChanges(dirty)

    const currentValues = () => form.getFieldsValue(true) as Values
    const hasChanges = (item: Item) =>
        Object.keys(changes(currentValues(), item)).length > 0

    const mutation = useMutation({
        mutationFn: async (values: Values) => {
            if (!saved) return { item: await create(values), changed: true }
            const body = changes(values, saved)
            if (Object.keys(body).length === 0) return { item: saved, changed: false }
            return { item: await update(saved.id, body), changed: true }
        },
        onMutate: () => {
            setError(null)
            setNotice(null)
        },
        onSuccess: async ({ item, changed }, values) => {
            const changedSlug = slugNotice(values.slug.trim().toLowerCase(), item.slug)
            // Edits typed while the save was running are still unsaved.
            setDirty(hasChanges(item))
            if (!changed) {
                message.info('No changes to save')
                return
            }
            await cache(item)
            if (!saved) {
                message.success(`${label} created`)
                if (changedSlug) message.warning(changedSlug, 6)
                // Next keeps this page's state, so "New" would reopen filled in.
                form.resetFields()
                setDirty(false)
                router.replace(editHref(item))
                return
            }
            setSaved(item)
            setSlugUnlocked(false)
            form.setFieldsValue(
                untouched(synced(item), values, currentValues()) as Parameters<
                    typeof form.setFieldsValue
                >[0],
            )
            setDirty(hasChanges(item))
            setNotice(changedSlug)
            message.success(`${label} saved`)
        },
        onError: (err) => {
            const fieldErrors = getFieldErrors(err)
            if (fieldErrors.length === 0) {
                setError(getErrorMessage(err))
                return
            }
            form.setFields(
                fieldErrors.map(
                    ({ name, errors }) =>
                        ({ name, errors }) as Parameters<
                            typeof form.setFields
                        >[0][number],
                ),
            )
            setError('Please fix the highlighted fields.')
        },
    })

    const unlockSlug = () =>
        modal.confirm({
            title: 'Change the slug?',
            content: `Changing the slug of a published ${label.toLowerCase()} breaks its existing links and search results.`,
            okText: 'Change slug',
            okButtonProps: { danger: true },
            onOk: () => setSlugUnlocked(true),
        })

    return {
        saved,
        setDirty,
        error,
        notice,
        slugLocked: saved?.status === 'published' && !slugUnlocked,
        unlockSlug,
        saving: mutation.isPending,
        save: (values: Values) => mutation.mutate(values),
    }
}
