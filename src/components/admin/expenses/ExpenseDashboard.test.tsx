import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { currentMonth, shiftMonth } from '@/lib/admin/month'
import type { ExpenseDashboard as Dashboard } from '@/types/expense'
import { AdminProviders } from '../AdminProviders'
import { ExpenseDashboard } from './ExpenseDashboard'

const replace = vi.fn()
const navigation = vi.hoisted(() => ({ search: '' }))
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace }),
    usePathname: () => '/admin/expenses',
    useSearchParams: () => new URLSearchParams(navigation.search),
}))

const expensesApi = vi.hoisted(() => ({
    getExpenseDashboard: vi.fn(),
    getWeeklyReport: vi.fn(),
}))
vi.mock('@/lib/admin/expenses-api', () => expensesApi)

/** October 2026 with a budget, some spending and the rent still due. */
const dashboard = (overrides: Partial<Dashboard> = {}): Dashboard => ({
    month: '2026-10',
    summary: { budget: 2700000, spent: 110000, upcoming: 1500000, remaining: 1090000 },
    comparison: {
        throughDay: 31,
        spent: 110000,
        previousSpent: 320000,
        difference: -210000,
    },
    pendingRecurring: [
        {
            id: 1,
            productId: 2,
            product: 'বাসা ভাড়া',
            categoryId: 2,
            dueDay: 5,
            note: null,
            lastAmount: 1500000,
        },
    ],
    categories: [
        { id: 1, name: 'বাজার', budget: 100000, spent: 90000, upcoming: 0 },
        { id: 2, name: 'বাসা', budget: 1500000, spent: 0, upcoming: 1500000 },
        { id: 3, name: 'অন্যান্য', budget: null, spent: 20000, upcoming: 0 },
    ],
    daily: [
        { date: '2026-10-01', total: 0 },
        { date: '2026-10-02', total: 70000 },
    ],
    recent: [
        {
            id: 7,
            spentOn: '2026-10-02',
            note: 'কারওয়ান বাজার',
            itemCount: 2,
            total: 70000,
            createdAt: '2026-10-02T10:00:00Z',
        },
    ],
    ...overrides,
})

const renderDashboard = () =>
    render(
        <AdminProviders>
            <ExpenseDashboard />
        </AdminProviders>,
    )

describe('ExpenseDashboard', () => {
    beforeEach(() => {
        navigation.search = 'month=2026-10'
        expensesApi.getExpenseDashboard.mockResolvedValue(dashboard())
        expensesApi.getWeeklyReport.mockResolvedValue({
            month: '2026-10',
            total: 70000,
            weeks: [
                { start: '2026-10-01', end: '2026-10-02', total: 70000 },
                { start: '2026-10-03', end: '2026-10-09', total: 0 },
            ],
        })
    })

    afterEach(() => {
        vi.clearAllMocks()
    })

    it('loads the month from the URL and shows the summary', async () => {
        renderDashboard()

        expect(await screen.findByText('৳27,000')).toBeInTheDocument()
        expect(expensesApi.getExpenseDashboard).toHaveBeenCalledWith('2026-10')
        expect(screen.getByText('October 2026')).toBeInTheDocument()
        expect(screen.getByText('৳1,100')).toBeInTheDocument()
        expect(screen.getByText('৳10,900')).toBeInTheDocument()
        expect(
            screen.getByText('৳2,100 less than September, up to the 31st'),
        ).toBeInTheDocument()
    })

    it('lists what is still due with the last amount paid', async () => {
        renderDashboard()

        const due = await screen.findByRole('region', { name: 'Due this month' })
        expect(within(due).getByText('বাসা ভাড়া')).toBeInTheDocument()
        expect(within(due).getByText('Usually on the 5th')).toBeInTheDocument()
        expect(within(due).getByText('৳15,000')).toBeInTheDocument()
    })

    it('shows categories with and without a budget, and warns near the limit', async () => {
        renderDashboard()

        const categories = await screen.findByRole('region', { name: 'By category' })
        expect(within(categories).getByText('90%')).toBeInTheDocument()
        expect(within(categories).getByText('No budget')).toBeInTheDocument()
        expect(within(categories).getByText('৳15,000 still due')).toBeInTheDocument()
    })

    it('shows the weekly totals and the recent expenses', async () => {
        renderDashboard()

        const weeks = await screen.findByRole('region', { name: 'Week by week' })
        expect(await within(weeks).findByText('Oct 1 – 2')).toBeInTheDocument()
        const recent = screen.getByRole('region', { name: 'Recent expenses' })
        expect(within(recent).getByText('কারওয়ান বাজার')).toBeInTheDocument()
        expect(within(recent).getByText('2 items')).toBeInTheDocument()
    })

    it('says so when the month has no budget', async () => {
        expensesApi.getExpenseDashboard.mockResolvedValue(
            dashboard({
                summary: { budget: null, spent: 0, upcoming: 0, remaining: null },
            }),
        )
        renderDashboard()

        expect(await screen.findByText('Not set')).toBeInTheDocument()
        expect(screen.getByText('Set a budget to see this')).toBeInTheDocument()
    })

    it('switches months through the URL and stops at the current month', async () => {
        navigation.search = ''
        renderDashboard()
        await screen.findByText('৳27,000')

        expect(expensesApi.getExpenseDashboard).toHaveBeenCalledWith(currentMonth())
        expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()

        fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
        expect(replace).toHaveBeenCalledWith(
            `/admin/expenses?month=${shiftMonth(currentMonth(), -1)}`,
            { scroll: false },
        )
    })
})
