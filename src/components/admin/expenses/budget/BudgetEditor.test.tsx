import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { category, httpError, renderAdmin } from '../test-utils'
import { BudgetEditor } from './BudgetEditor'

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    usePathname: () => '/admin/expenses/budget',
    useSearchParams: () => new URLSearchParams('month=2026-11'),
}))

const api = vi.hoisted(() => ({
    getBudget: vi.fn(),
    saveBudget: vi.fn(),
    copyPreviousBudget: vi.fn(),
    listCategories: vi.fn(),
}))
vi.mock('@/lib/admin/expenses-api', () => api)

const budget = (items: { categoryId: number; amount: number }[]) => ({
    month: '2026-11',
    total: items.reduce((sum, i) => sum + i.amount, 0),
    items: items.map((i, index) => ({
        id: index + 1,
        month: '2026-11',
        note: null,
        ...i,
    })),
})

describe('BudgetEditor', () => {
    beforeEach(() => {
        api.listCategories.mockResolvedValue([
            category(1, 'বাজার'),
            category(2, 'বাসা'),
            category(3, 'পুরনো', false),
        ])
    })

    afterEach(() => vi.clearAllMocks())

    it('lists shown categories with their amounts and the total', async () => {
        api.getBudget.mockResolvedValue(budget([{ categoryId: 1, amount: 1200000 }]))
        renderAdmin(<BudgetEditor />)

        expect(await screen.findByLabelText('বাজার')).toHaveValue('12000')
        expect(screen.getByLabelText('বাসা')).toHaveValue('')
        // Hidden categories without a budget this month are left out.
        expect(screen.queryByLabelText('পুরনো')).not.toBeInTheDocument()
        expect(screen.getByText('৳12,000')).toBeInTheDocument()
        expect(api.getBudget).toHaveBeenCalledWith('2026-11')
    })

    it('saves the filled categories in poisha', async () => {
        api.getBudget.mockResolvedValue(budget([{ categoryId: 1, amount: 1200000 }]))
        api.saveBudget.mockResolvedValue(budget([]))
        renderAdmin(<BudgetEditor />)

        fireEvent.change(await screen.findByLabelText('বাসা'), {
            target: { value: '15000' },
        })
        fireEvent.click(screen.getByRole('button', { name: /save budget/i }))

        await waitFor(() =>
            expect(api.saveBudget).toHaveBeenCalledWith('2026-11', [
                { categoryId: 1, amount: 1200000 },
                { categoryId: 2, amount: 1500000 },
            ]),
        )
    })

    it('offers to copy last month when the month is empty', async () => {
        api.getBudget.mockResolvedValue(budget([]))
        api.copyPreviousBudget.mockRejectedValue(httpError(404, 'nothing'))
        renderAdmin(<BudgetEditor />)

        fireEvent.click(await screen.findByRole('button', { name: /copy last month/i }))

        await waitFor(() =>
            expect(api.copyPreviousBudget).toHaveBeenCalledWith('2026-11'),
        )
        expect(
            await screen.findByText('October 2026 has no budget to copy.'),
        ).toBeInTheDocument()
    })
})
