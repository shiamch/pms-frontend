import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OutlineDrawer } from './OutlineDrawer'

type Listener = (event: { matches: boolean }) => void

describe('OutlineDrawer', () => {
    const listeners = new Set<Listener>()
    const matchMedia = vi.fn(() => ({
        matches: false,
        addEventListener: (_: string, listener: Listener) => listeners.add(listener),
        removeEventListener: (_: string, listener: Listener) =>
            listeners.delete(listener),
    }))
    const resize = (matches: boolean) =>
        listeners.forEach((listener) => listener({ matches }))

    const openDrawer = () => {
        const view = render(
            <OutlineDrawer title="Node" position="২ / ৮">
                outline
            </OutlineDrawer>,
        )
        fireEvent.click(screen.getByRole('button', { name: /Node.*২ \/ ৮/ }))
        return { ...view, dialog: view.container.querySelector('dialog')! }
    }

    beforeEach(() => {
        vi.stubGlobal('matchMedia', matchMedia)
        // jsdom has the dialog element but not its methods.
        HTMLDialogElement.prototype.showModal = function () {
            this.open = true
        }
        HTMLDialogElement.prototype.close = function () {
            this.open = false
        }
    })

    afterEach(() => {
        listeners.clear()
        matchMedia.mockClear()
        vi.unstubAllGlobals()
    })

    it('closes when the wide layout appears', () => {
        const { dialog } = openDrawer()
        expect(matchMedia).toHaveBeenCalledWith('(min-width: 1024px)')

        resize(false)
        expect(dialog.open).toBe(true)

        resize(true)
        expect(dialog.open).toBe(false)
    })

    it('stops listening when unmounted', () => {
        const { unmount } = openDrawer()
        expect(listeners.size).toBe(1)

        unmount()
        expect(listeners.size).toBe(0)
    })
})
