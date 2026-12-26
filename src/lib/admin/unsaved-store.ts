import { create } from 'zustand'

interface UnsavedState {
    dirty: boolean
    setDirty: (dirty: boolean) => void
    /** Throws away the unsaved changes of the open form, if it can. */
    discard: (() => void) | null
    setDiscard: (discard: (() => void) | null) => void
}

/** Tracks whether a form has unsaved changes, so navigation can warn first. */
export const useUnsavedStore = create<UnsavedState>()((set) => ({
    dirty: false,
    setDirty: (dirty) => set({ dirty }),
    discard: null,
    setDiscard: (discard) => set({ discard }),
}))

/**
 * Asks before leaving when there are unsaved changes. Returns true to continue;
 * the form's unsaved changes are then discarded.
 */
export const confirmLeave = () => {
    const { dirty, discard } = useUnsavedStore.getState()
    if (!dirty) return true
    if (!window.confirm('You have unsaved changes. Leave this page anyway?')) return false
    discard?.()
    return true
}
