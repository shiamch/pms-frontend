import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Next.js replaces these calls at build time; outside a build they do not exist.
vi.mock('next/font/google', () => {
    const font = () => ({ variable: '', className: '' })
    return { Inter: font, Hind_Siliguri: font, JetBrains_Mono: font }
})

afterEach(() => {
    cleanup()
})

// antd's responsive helpers need matchMedia, which jsdom lacks.
if (typeof window !== 'undefined' && !window.matchMedia) {
    window.matchMedia = (query: string) =>
        ({
            matches: false,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        }) as MediaQueryList
}

// antd's Select dropdown measures itself with ResizeObserver, which jsdom lacks.
if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    } as unknown as typeof ResizeObserver
}
