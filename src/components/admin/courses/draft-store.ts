import { create } from 'zustand'

/** Unsaved text of one form. */
export interface Draft<Values, Item> {
    values: Values
    /** The version the edits started from; none when creating. */
    saved?: Item
    /** The owner already agreed to change the slug of a published item. */
    slugUnlocked: boolean
}

interface DraftState {
    drafts: Record<string, Draft<unknown, unknown>>
}

/**
 * Unsaved text per form, kept in this tab until it is saved or discarded. The
 * browser's Back button leaves a page without asking, and Next keeps only the
 * last few pages, so the text cannot live in the page alone.
 */
export const useDraftStore = create<DraftState>()(() => ({ drafts: {} }))

/** One key per form, so texts of different items never mix. */
export const draftKeys = {
    newCourse: 'new-course',
    course: (id: number) => `course:${id}`,
    newLesson: (sectionId: number) => `new-lesson:${sectionId}`,
    lesson: (id: number) => `lesson:${id}`,
}

/** The unsaved text of a form, if there is any. */
export const readDraft = <Values, Item>(key: string) =>
    useDraftStore.getState().drafts[key] as Draft<Values, Item> | undefined

/** Keeps the unsaved text of a form. */
export const writeDraft = <Values, Item>(key: string, draft: Draft<Values, Item>) =>
    useDraftStore.setState(({ drafts }) => ({ drafts: { ...drafts, [key]: draft } }))

/** Forgets the unsaved text of a form. */
export const dropDraft = (key: string) =>
    useDraftStore.setState(({ drafts }) => ({
        drafts: Object.fromEntries(
            Object.entries(drafts).filter(([other]) => other !== key),
        ),
    }))

/** True while a form has unsaved text. */
export const useHasDraft = (key: string) => useDraftStore((state) => key in state.drafts)
