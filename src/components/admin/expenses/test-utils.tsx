import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { ExpenseCategory, Product } from '@/types/expense'
import { AdminProviders } from '../AdminProviders'

/** Renders inside the admin providers (antd App, theme, React Query). */
export const renderAdmin = (ui: ReactNode) =>
    render(<AdminProviders>{ui}</AdminProviders>)

export const category = (id: number, name: string, isActive = true): ExpenseCategory => ({
    id,
    name,
    isActive,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
})

export const product = (
    id: number,
    name: string,
    categoryId: number,
    extra: Partial<Product> = {},
): Product => ({
    id,
    name,
    categoryId,
    defaultUnit: null,
    isActive: true,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    ...extra,
})

export const page = <T,>(data: T[]) => ({
    data,
    total: data.length,
    currentPage: 1,
    perPage: 20,
})

/** An axios-like error with a backend message, e.g. a 409 "in use". */
export const httpError = (status: number, msg: string) =>
    Object.assign(new Error(msg), {
        isAxiosError: true,
        response: { status, data: { errors: [{ msg, location: 'server' }] } },
    })
