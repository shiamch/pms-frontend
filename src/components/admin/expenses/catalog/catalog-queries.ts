import { useQueryClient } from '@tanstack/react-query'

/** React Query keys of the expense catalog. */
export const catalogKeys = {
    categories: ['expense-categories'] as const,
    products: ['expense-products'] as const,
}

/**
 * Returns a function that refreshes everything that shows category or
 * product names: the catalog lists and the expense dashboard.
 */
export const useRefreshCatalog = () => {
    const queryClient = useQueryClient()
    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: catalogKeys.categories }),
            queryClient.invalidateQueries({ queryKey: catalogKeys.products }),
            queryClient.invalidateQueries({ queryKey: ['expense-dashboard'] }),
        ])
}
