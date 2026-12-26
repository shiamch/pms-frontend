import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { category, product, renderAdmin } from '../test-utils'
import { PendingRecurringCard } from '../PendingRecurringCard'
import { RecurringList } from './RecurringList'

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    usePathname: () => '/admin/expenses/recurring',
    useSearchParams: () => new URLSearchParams(),
}))

const api = vi.hoisted(() => ({
    listRecurring: vi.fn(),
    getRecurring: vi.fn(),
    createRecurring: vi.fn(),
    updateRecurring: vi.fn(),
    deleteRecurring: vi.fn(),
    payRecurring: vi.fn(),
    skipRecurring: vi.fn(),
    undoSkip: vi.fn(),
    listProducts: vi.fn(),
    listCategories: vi.fn(),
}))
vi.mock('@/lib/admin/expenses-api', () => api)

const rent = product(5, 'বাসা ভাড়া', 2, { category: category(2, 'বাসা') })

const pendingRent = {
    id: 1,
    productId: 5,
    product: 'বাসা ভাড়া',
    categoryId: 2,
    dueDay: 5,
    note: null,
    lastAmount: 1500000,
}

describe('Due this month', () => {
    afterEach(() => vi.clearAllMocks())

    it('pays with last month’s amount pre-filled, for the dashboard month', async () => {
        api.payRecurring.mockResolvedValue({
            occurrence: {},
            expense: { total: 1450000 },
        })
        renderAdmin(<PendingRecurringCard items={[pendingRent]} month="2026-11" />)

        fireEvent.click(screen.getByRole('button', { name: 'Paid' }))
        const amount = await screen.findByLabelText('Amount paid')
        expect(amount).toHaveValue('15000')

        fireEvent.change(amount, { target: { value: '14500' } })
        fireEvent.click(screen.getByRole('button', { name: 'Mark as paid' }))

        await waitFor(() =>
            expect(api.payRecurring).toHaveBeenCalledWith(
                1,
                expect.objectContaining({ month: '2026-11', lineTotal: 1450000 }),
            ),
        )
    })

    it('skips a month after confirming', async () => {
        api.skipRecurring.mockResolvedValue({})
        renderAdmin(<PendingRecurringCard items={[pendingRent]} month="2026-12" />)

        fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
        // The confirmation adds a second "Skip" button: the one inside the popup.
        const popup = await screen.findByRole('tooltip')
        fireEvent.click(within(popup).getByRole('button', { name: 'Skip' }))

        await waitFor(() =>
            expect(api.skipRecurring).toHaveBeenCalledWith(1, { month: '2026-12' }),
        )
    })
})

describe('RecurringList', () => {
    beforeEach(() => {
        api.listRecurring.mockResolvedValue([
            {
                id: 1,
                productId: 5,
                product: rent,
                dueDay: 5,
                isActive: false,
                note: null,
                lastAmount: 1500000,
                createdAt: '',
                updatedAt: '',
            },
        ])
        api.getRecurring.mockResolvedValue({
            id: 1,
            occurrences: [
                {
                    id: 9,
                    recurringExpenseId: 1,
                    month: '2026-12',
                    status: 'skipped',
                    expenseItemId: null,
                    note: 'গ্রামের বাড়িতে',
                    createdAt: '',
                },
                {
                    id: 8,
                    recurringExpenseId: 1,
                    month: '2026-11',
                    status: 'paid',
                    expenseItemId: 70,
                    note: null,
                    createdAt: '',
                },
            ],
        })
        api.undoSkip.mockResolvedValue(undefined)
    })

    afterEach(() => vi.clearAllMocks())

    it('shows the due day, last amount and a paused tag', async () => {
        renderAdmin(<RecurringList />)

        expect(await screen.findByText('বাসা ভাড়া')).toBeInTheDocument()
        expect(screen.getByText('Paused')).toBeInTheDocument()
        expect(
            screen.getByText('Every month on the 5th · last paid ৳15,000'),
        ).toBeInTheDocument()
    })

    it('shows the history and undoes a skip', async () => {
        renderAdmin(<RecurringList />)

        fireEvent.click(
            await screen.findByRole('button', { name: 'History of বাসা ভাড়া' }),
        )
        expect(await screen.findByText('গ্রামের বাড়িতে')).toBeInTheDocument()
        expect(screen.getByText('Paid')).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: 'Undo skip' }))
        await waitFor(() => expect(api.undoSkip).toHaveBeenCalledWith(1, '2026-12'))
    })
})
