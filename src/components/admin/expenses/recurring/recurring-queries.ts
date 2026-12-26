import { useQueryClient } from '@tanstack/react-query'

export const recurringKeys = {
    list: ['recurring-expenses'] as const,
    one: (id: number) => ['recurring-expense', id] as const,
}

/**
 * Returns a function that refreshes everything a payment, skip or recurring
 * change can affect: the recurring lists, the dashboard and the expense lists.
 */
export const useRefreshRecurring = () => {
    const queryClient = useQueryClient()
    return () =>
        Promise.all(
            [
                recurringKeys.list,
                ['recurring-expense'],
                ['expense-dashboard'],
                ['expense-weekly'],
                ['expenses'],
            ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        )
}
