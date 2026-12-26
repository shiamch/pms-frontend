import { useEffect } from 'react'
import { useUnsavedStore } from './unsaved-store'

/**
 * Warns before closing or reloading the tab while `dirty`, and shares the flag with the menu.
 * `onDiscard` runs when the owner confirms leaving without saving.
 */
export const useUnsavedChanges = (dirty: boolean, onDiscard?: () => void) => {
    const setDirty = useUnsavedStore((state) => state.setDirty)
    const setDiscard = useUnsavedStore((state) => state.setDiscard)

    useEffect(() => {
        setDirty(dirty)
    }, [dirty, setDirty])

    useEffect(() => () => setDirty(false), [setDirty])

    useEffect(() => {
        setDiscard(onDiscard ?? null)
        return () => setDiscard(null)
    }, [onDiscard, setDiscard])

    useEffect(() => {
        if (!dirty) return
        const warn = (event: BeforeUnloadEvent) => {
            event.preventDefault()
        }
        window.addEventListener('beforeunload', warn)
        return () => window.removeEventListener('beforeunload', warn)
    }, [dirty])
}
