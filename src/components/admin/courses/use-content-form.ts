'use client'

import { useMutation } from '@tanstack/react-query'
import { App, type FormInstance } from 'antd'
import { isAxiosError } from 'axios'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { ExpectedVersion } from '@/lib/admin/courses-api'
import { getErrorMessage, getFieldErrors } from '@/lib/admin/errors'
import { useUnsavedChanges } from '@/lib/admin/use-unsaved-changes'
import type { PublishStatus } from '@/types/course'
import { dropDraft, readDraft, useHasDraft, writeDraft } from './draft-store'

const slugNotice = (typed: string, saved: string) =>
    typed && typed !== saved
        ? `Saved with slug “${saved}” because “${typed}” was taken.`
        : null

const isConflict = (err: unknown) => isAxiosError(err) && err.response?.status === 409

const isNewer = (item: { updatedAt: string }, than: { updatedAt: string }) =>
    Date.parse(item.updatedAt) > Date.parse(than.updatedAt)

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
    /** Names the unsaved text of this form; see `draftKeys`. */
    draftKey: string
    /** The latest known version of the item being edited; leave out to create one. */
    item?: Item
    label: 'Course' | 'Lesson'
    /** Form values of an item, or of a new one. */
    toValues: (item?: Item) => Values
    create: (values: Values) => Promise<Item>
    /** Only the fields that differ from the saved item. */
    changes: (values: Values, saved: Item) => Body
    update: (id: number, body: Body & ExpectedVersion) => Promise<Item>
    /** Gets the item again after it changed elsewhere. */
    fetchLatest: (id: number) => Promise<Item>
    /** Form values the server may have changed while saving. */
    synced: (result: Item) => Partial<Values>
    /** Refreshes cached data after a save. */
    cache: (result: Item) => Promise<unknown>
    editHref: (result: Item) => string
}

/**
 * Saving, errors, slug lock and unsaved text of a course or lesson form. Give the
 * form the `draftKey` as its React key, so each item has its own form.
 */
export const useContentForm = <
    Values extends { slug: string },
    Item extends { id: number; slug: string; status: PublishStatus; updatedAt: string },
    Body extends object,
>({
    form,
    draftKey,
    item,
    label,
    toValues,
    create,
    changes,
    update,
    fetchLatest,
    synced,
    cache,
    editHref,
}: ContentFormOptions<Values, Item, Body>) => {
    const { message, modal } = App.useApp()
    const router = useRouter()
    const [restored] = useState(() => readDraft<Values, Item>(draftKey))
    const [initialValues] = useState(() => restored?.values ?? toValues(item))
    // The version the edits are based on, not always the latest one.
    const [saved, setSaved] = useState<Item | undefined>(restored ? restored.saved : item)
    const [slugUnlocked, setSlugUnlocked] = useState(restored?.slugUnlocked ?? false)
    const [error, setError] = useState<string | null>(null)
    const [conflict, setConflict] = useState(false)
    const [notice, setNotice] = useState<string | null>(null)
    const discarded = useRef(false)
    const dirty = useHasDraft(draftKey)

    const currentValues = () => form.getFieldsValue(true) as Values
    const setValues = (values: Partial<Values>) =>
        form.setFieldsValue(values as Parameters<typeof form.setFieldsValue>[0])

    const clearAlerts = () => {
        setError(null)
        setConflict(false)
        setNotice(null)
    }

    /** Shows a version, or an empty form, with nothing unsaved. */
    const showVersion = (version?: Item) => {
        form.resetFields()
        setValues(toValues(version))
        setSaved(version)
        setSlugUnlocked(false)
        clearAlerts()
        dropDraft(draftKey)
    }

    /**
     * After a save, edits typed while it was running are still unsaved. They are
     * read from the draft: the page may have been opened again since.
     */
    const keepRemainingEdits = (version: Item, server: Partial<Values> = {}) => {
        const draft = readDraft<Values, Item>(draftKey)
        if (!draft) return
        const values = { ...draft.values, ...server }
        if (Object.keys(changes(values, version)).length === 0) {
            dropDraft(draftKey)
            return
        }
        writeDraft(draftKey, { values, saved: version, slugUnlocked: false })
    }

    const discard = () => {
        discarded.current = true
        showVersion(saved)
    }
    useUnsavedChanges(dirty, discard)

    const mutation = useMutation({
        mutationFn: async (values: Values) => {
            if (!saved) return { result: await create(values), changed: true }
            const body = changes(values, saved)
            if (Object.keys(body).length === 0) return { result: saved, changed: false }
            const versioned = { ...body, expectedUpdatedAt: saved.updatedAt }
            return { result: await update(saved.id, versioned), changed: true }
        },
        onMutate: () => {
            discarded.current = false
            clearAlerts()
        },
        onSuccess: async ({ result, changed }, values) => {
            if (!changed) {
                keepRemainingEdits(result)
                message.info('No changes to save')
                return
            }
            await cache(result)
            message.success(`${label} ${saved ? 'saved' : 'created'}`)
            if (discarded.current) {
                // The owner left during the save. Text typed since then keeps the
                // older version, so saving it asks to load the latest one.
                if (saved && !readDraft(draftKey)) showVersion(result)
                return
            }
            const changedSlug = slugNotice(values.slug.trim().toLowerCase(), result.slug)
            if (!saved) {
                if (changedSlug) message.warning(changedSlug, 6)
                // Next keeps this page's state, so "New" would reopen filled in.
                showVersion()
                router.replace(editHref(result))
                return
            }
            setSaved(result)
            setSlugUnlocked(false)
            const server = untouched(
                synced(result),
                values,
                currentValues(),
            ) as Partial<Values>
            setValues(server)
            keepRemainingEdits(result, server)
            setNotice(changedSlug)
        },
        onError: (err) => {
            if (discarded.current) return
            const fieldErrors = getFieldErrors(err)
            if (fieldErrors.length === 0) {
                setConflict(isConflict(err))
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
    const saving = mutation.isPending

    // Pages are kept and data is cached, so the form may hold an older version.
    if (item && saved && !dirty && !saving && isNewer(item, saved)) setSaved(item)
    useEffect(() => {
        if (!saved || readDraft(draftKey)) return
        form.setFieldsValue(toValues(saved) as Parameters<typeof form.setFieldsValue>[0])
    }, [saved, draftKey, form, toValues])

    const unlockSlug = () =>
        modal.confirm({
            title: 'Change the slug?',
            content: `Changing the slug of a published ${label.toLowerCase()} breaks its existing links and search results.`,
            okText: 'Change slug',
            okButtonProps: { danger: true },
            onOk: () => setSlugUnlocked(true),
        })

    const showLatest = async (id: number) => {
        try {
            showVersion(await fetchLatest(id))
        } catch (err) {
            setError(getErrorMessage(err))
        }
    }

    const loadLatest = (id: number) =>
        modal.confirm({
            title: 'Load the latest version?',
            content: `This replaces your unsaved text with the saved ${label.toLowerCase()}. Copy anything you want to keep first.`,
            okText: 'Discard my text',
            cancelText: 'Keep my text',
            okButtonProps: { danger: true },
            onOk: () => showLatest(id),
        })

    return {
        saved,
        initialValues,
        /** Call on every edit. */
        changed: () =>
            writeDraft(draftKey, { values: currentValues(), saved, slugUnlocked }),
        discard,
        error,
        notice,
        loadLatest: conflict && saved ? () => loadLatest(saved.id) : undefined,
        slugLocked: saved?.status === 'published' && !slugUnlocked,
        unlockSlug,
        saving,
        /** Creating ends on another page, so nothing may be typed meanwhile. */
        creating: saving && !saved,
        save: (values: Values) => mutation.mutate(values),
    }
}
