import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Expense } from '@/types/expense'
import { ExpenseForm } from './ExpenseForm'
import { category, page, product, renderAdmin } from './test-utils'

const push = vi.fn()
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }),
    usePathname: () => '/admin/expenses/7/edit',
    useSearchParams: () => new URLSearchParams(),
}))

const api = vi.hoisted(() => ({
    listProducts: vi.fn(),
    listCategories: vi.fn(),
    createExpense: vi.fn(),
    updateExpense: vi.fn(),
    deleteExpense: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
}))
vi.mock('@/lib/admin/expenses-api', () => api)

const rice = product(1, 'চাল', 1, { defaultUnit: 'kg', category: category(1, 'বাজার') })

const expense: Expense = {
    id: 7,
    spentOn: '2026-11-21',
    note: null,
    total: 37500,
    createdAt: '',
    updatedAt: '',
    items: [
        {
            id: 70,
            expenseId: 7,
            productId: 1,
            product: rice,
            quantity: 5,
            unit: 'kg',
            unitPrice: 7500,
            lineTotal: 37500,
            note: null,
        },
    ],
}

describe('ExpenseForm', () => {
    beforeEach(() => {
        api.listProducts.mockResolvedValue(page([rice]))
        api.listCategories.mockResolvedValue([category(1, 'বাজার')])
        api.updateExpense.mockImplementation((id: number) =>
            Promise.resolve({ ...expense, id }),
        )
    })

    afterEach(() => vi.clearAllMocks())

    it('loads an expense with its product, amounts in taka and the total', async () => {
        renderAdmin(<ExpenseForm expense={expense} />)

        expect(await screen.findByText('চাল')).toBeInTheDocument()
        expect(screen.getByLabelText('Amount paid')).toHaveValue('375')
        expect(screen.getByText('৳375')).toBeInTheDocument()
    })

    it('recalculates the amount from quantity × price until it is typed by hand', async () => {
        renderAdmin(<ExpenseForm expense={expense} />)
        await screen.findByText('চাল')

        fireEvent.change(screen.getByLabelText('Qty'), { target: { value: '6' } })
        await waitFor(() =>
            expect(screen.getByLabelText('Amount paid')).toHaveValue('450'),
        )

        // A bargained amount is kept even when the quantity changes again.
        fireEvent.change(screen.getByLabelText('Amount paid'), {
            target: { value: '440' },
        })
        fireEvent.change(screen.getByLabelText('Qty'), { target: { value: '7' } })
        await waitFor(() => expect(screen.getByLabelText('Qty')).toHaveValue('7'))
        expect(screen.getByLabelText('Amount paid')).toHaveValue('440')
    })

    it('saves in poisha, keeps the line id and returns to that month', async () => {
        renderAdmin(<ExpenseForm expense={expense} />)
        await screen.findByText('চাল')

        fireEvent.change(screen.getByLabelText('Amount paid'), {
            target: { value: '370' },
        })
        fireEvent.click(screen.getByRole('button', { name: /save/i }))

        await waitFor(() =>
            expect(api.updateExpense).toHaveBeenCalledWith(7, {
                spentOn: '2026-11-21',
                note: null,
                items: [
                    {
                        id: 70,
                        productId: 1,
                        quantity: 5,
                        unit: 'kg',
                        unitPrice: 7500,
                        lineTotal: 37000,
                    },
                ],
            }),
        )
        await waitFor(() =>
            expect(push).toHaveBeenCalledWith('/admin/expenses?month=2026-11'),
        )
    })

    it('asks for a product and an amount on a new expense', async () => {
        renderAdmin(<ExpenseForm />)

        fireEvent.click(screen.getByRole('button', { name: /add expense/i }))

        expect(await screen.findByText('Pick a product')).toBeInTheDocument()
        expect(screen.getByText('Enter the amount')).toBeInTheDocument()
        expect(api.createExpense).not.toHaveBeenCalled()
    })
})
