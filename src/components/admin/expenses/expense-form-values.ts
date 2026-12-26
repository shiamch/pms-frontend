import type { ExpenseInput } from '@/lib/admin/expenses-api'
import { toPoisha, toTaka } from '@/lib/admin/money'
import type { Expense, Product, Unit } from '@/types/expense'

/** One line as the form holds it: money in taka, empty fields undefined. */
export interface ItemFormValues {
    id?: number
    productId?: number
    quantity?: number
    unit?: Unit
    unitPrice?: number
    lineTotal?: number
}

export interface ExpenseFormValues {
    spentOn: string
    note?: string
    items: ItemFormValues[]
}

/** A new, empty line. */
export const emptyItem = (): ItemFormValues => ({ quantity: 1 })

/** Form values for an existing expense, or a blank one dated `today`. */
export const toFormValues = (today: string, expense?: Expense): ExpenseFormValues => {
    if (!expense) return { spentOn: today, note: '', items: [emptyItem()] }
    return {
        spentOn: expense.spentOn,
        note: expense.note ?? '',
        items: expense.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            quantity: item.quantity,
            unit: item.unit ?? undefined,
            unitPrice: item.unitPrice === null ? undefined : toTaka(item.unitPrice),
            lineTotal: toTaka(item.lineTotal),
        })),
    }
}

/** Request body for the API: money in poisha, blanks as null. */
export const toInput = (values: ExpenseFormValues): ExpenseInput => ({
    spentOn: values.spentOn,
    note: values.note?.trim() || null,
    items: values.items.map((item) => ({
        ...(item.id ? { id: item.id } : {}),
        productId: item.productId as number,
        quantity: item.quantity ?? 1,
        unit: item.unit ?? null,
        unitPrice: item.unitPrice === undefined ? null : toPoisha(item.unitPrice),
        lineTotal: toPoisha(item.lineTotal ?? 0),
    })),
})

/** Sum of the lines in taka, for the running total under the form. */
export const formTotal = (items: ItemFormValues[] = []) =>
    items.reduce((sum, item) => sum + (item?.lineTotal ?? 0), 0)

/** quantity × unit price, rounded to poisha, or undefined if either is missing. */
export const computedLineTotal = (item?: ItemFormValues) => {
    if (item?.quantity === undefined || item.unitPrice === undefined) return undefined
    return Math.round(item.quantity * item.unitPrice * 100) / 100
}

/** Products already used by an expense, so the pickers can show them. */
export const knownProducts = (expense?: Expense) =>
    (expense?.items ?? [])
        .map((item) => item.product)
        .filter((product): product is Product => Boolean(product))
