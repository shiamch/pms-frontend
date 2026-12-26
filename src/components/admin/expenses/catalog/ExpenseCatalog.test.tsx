import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { category, httpError, page, product, renderAdmin } from '../test-utils'
import { ExpenseCatalog } from './ExpenseCatalog'

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    usePathname: () => '/admin/expenses/catalog',
    useSearchParams: () => new URLSearchParams(),
}))

const api = vi.hoisted(() => ({
    listCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
    listProducts: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    deleteProduct: vi.fn(),
}))
vi.mock('@/lib/admin/expenses-api', () => api)

describe('ExpenseCatalog', () => {
    beforeEach(() => {
        api.listCategories.mockResolvedValue([
            category(1, 'বাজার'),
            category(2, 'পুরনো', false),
        ])
        api.listProducts.mockResolvedValue(
            page([
                product(10, 'চাল', 1, {
                    defaultUnit: 'kg',
                    category: category(1, 'বাজার'),
                }),
            ]),
        )
    })

    afterEach(() => vi.clearAllMocks())

    it('lists categories (hidden ones tagged) and products with category and unit', async () => {
        renderAdmin(<ExpenseCatalog />)

        const categories = await screen.findByRole('region', { name: 'Categories' })
        expect(await within(categories).findByText('বাজার')).toBeInTheDocument()
        expect(within(categories).getByText('Hidden')).toBeInTheDocument()

        const products = screen.getByRole('region', { name: 'Products' })
        expect(await within(products).findByText('চাল')).toBeInTheDocument()
        expect(within(products).getByText('বাজার · kg')).toBeInTheDocument()
    })

    it('adds a category', async () => {
        api.createCategory.mockResolvedValue(category(3, 'বিল'))
        renderAdmin(<ExpenseCatalog />)
        const categories = await screen.findByRole('region', { name: 'Categories' })

        fireEvent.click(within(categories).getByRole('button', { name: /add/i }))
        fireEvent.change(await screen.findByLabelText('Name'), {
            target: { value: 'বিল' },
        })
        fireEvent.click(screen.getByRole('button', { name: 'Add' }))

        await waitFor(() =>
            expect(api.createCategory).toHaveBeenCalledWith({ name: 'বিল' }),
        )
    })

    it('shows a taken name next to the field', async () => {
        api.createCategory.mockRejectedValue(
            httpError(409, 'A category with this name already exists'),
        )
        renderAdmin(<ExpenseCatalog />)
        const categories = await screen.findByRole('region', { name: 'Categories' })

        fireEvent.click(within(categories).getByRole('button', { name: /add/i }))
        fireEvent.change(await screen.findByLabelText('Name'), {
            target: { value: 'বাজার' },
        })
        fireEvent.click(screen.getByRole('button', { name: 'Add' }))

        expect(
            await screen.findByText('A category with this name already exists'),
        ).toBeInTheDocument()
    })

    it('explains why a used category can not be deleted', async () => {
        api.deleteCategory.mockRejectedValue(
            httpError(409, 'This category is in use. Deactivate it instead of deleting.'),
        )
        renderAdmin(<ExpenseCatalog />)

        fireEvent.click(await screen.findByRole('button', { name: 'Delete বাজার' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))

        expect(
            await screen.findByText(
                'This category is in use. Deactivate it instead of deleting.',
            ),
        ).toBeInTheDocument()
        expect(api.deleteCategory).toHaveBeenCalledWith(1)
    })

    it('searches products by name after a pause', async () => {
        renderAdmin(<ExpenseCatalog />)
        await screen.findByText('চাল')

        fireEvent.change(screen.getByLabelText('Search products'), {
            target: { value: 'ডিম' },
        })

        await waitFor(
            () =>
                expect(api.listProducts).toHaveBeenLastCalledWith(
                    expect.objectContaining({ q: 'ডিম', currentPage: 1 }),
                ),
            { timeout: 2000 },
        )
    })
})
