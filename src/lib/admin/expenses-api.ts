import type { Paginated } from '@/types/blog'
import type {
    Expense,
    ExpenseCategory,
    ExpenseDashboard,
    ExpenseSummary,
    MonthBudget,
    Product,
    RecurringExpense,
    RecurringOccurrence,
    Unit,
    WeeklyReport,
} from '@/types/expense'
import { api } from './http'

/** Everything the expense dashboard shows for a `YYYY-MM` month. */
export const getExpenseDashboard = (month: string) =>
    api
        .get<ExpenseDashboard>('/admin/expense-reports/dashboard', { params: { month } })
        .then((res) => res.data)

/** Spending per Saturday-to-Friday week of a `YYYY-MM` month. */
export const getWeeklyReport = (month: string) =>
    api
        .get<WeeklyReport>('/admin/expense-reports/weekly', { params: { month } })
        .then((res) => res.data)

export interface CategoryInput {
    name: string
    isActive?: boolean
}

/** Every category by name; `isActive` filters to visible or hidden ones. */
export const listCategories = (isActive?: boolean) =>
    api
        .get<ExpenseCategory[]>('/admin/expense-categories', {
            params: isActive === undefined ? {} : { isActive },
        })
        .then((res) => res.data)

/** Creates a category. 409 if the name is taken. */
export const createCategory = (body: CategoryInput) =>
    api.post<ExpenseCategory>('/admin/expense-categories', body).then((res) => res.data)

/** Renames, hides or shows a category. */
export const updateCategory = (id: number, body: Partial<CategoryInput>) =>
    api
        .patch<ExpenseCategory>(`/admin/expense-categories/${id}`, body)
        .then((res) => res.data)

/** Deletes an unused category. 409 while products or budgets use it. */
export const deleteCategory = (id: number) =>
    api.delete(`/admin/expense-categories/${id}`).then(() => undefined)

export interface ProductInput {
    name: string
    categoryId: number
    defaultUnit?: Unit | null
    isActive?: boolean
}

export interface ListProductsParams {
    currentPage: number
    perPage: number
    q?: string
    categoryId?: number
    isActive?: boolean
}

/** Paginated products by name, each with its category. `q` matches part of the name. */
export const listProducts = (params: ListProductsParams) =>
    api.get<Paginated<Product>>('/admin/products', { params }).then((res) => res.data)

/** Creates a product. 409 if the name is taken. */
export const createProduct = (body: ProductInput) =>
    api.post<Product>('/admin/products', body).then((res) => res.data)

/** Updates only the given fields of a product. */
export const updateProduct = (id: number, body: Partial<ProductInput>) =>
    api.patch<Product>(`/admin/products/${id}`, body).then((res) => res.data)

/** Deletes an unused product. 409 while expenses or recurring expenses use it. */
export const deleteProduct = (id: number) =>
    api.delete(`/admin/products/${id}`).then(() => undefined)

export interface ExpenseItemInput {
    /** Only when editing: the existing line to change. */
    id?: number
    productId: number
    quantity?: number
    unit?: Unit | null
    unitPrice?: number | null
    lineTotal: number
    note?: string | null
}

export interface ExpenseInput {
    spentOn: string
    note?: string | null
    items: ExpenseItemInput[]
}

export interface ListExpensesParams {
    currentPage: number
    perPage: number
    month?: string
}

/** Expenses newest first, each with item count and total. */
export const listExpenses = (params: ListExpensesParams) =>
    api
        .get<Paginated<ExpenseSummary>>('/admin/expenses', { params })
        .then((res) => res.data)

/** One expense with its lines (and their products) and total. */
export const getExpense = (id: number) =>
    api.get<Expense>(`/admin/expenses/${id}`).then((res) => res.data)

/** Creates an expense with its lines. */
export const createExpense = (body: ExpenseInput) =>
    api.post<Expense>('/admin/expenses', body).then((res) => res.data)

/**
 * Updates an expense. `items` is the full new list: lines with an `id` are
 * changed, lines without one are added, missing lines are deleted.
 */
export const updateExpense = (id: number, body: Partial<ExpenseInput>) =>
    api.patch<Expense>(`/admin/expenses/${id}`, body).then((res) => res.data)

/** Deletes an expense and its lines. */
export const deleteExpense = (id: number) =>
    api.delete(`/admin/expenses/${id}`).then(() => undefined)

export interface RecurringInput {
    productId: number
    dueDay: number
    isActive?: boolean
    note?: string | null
}

/** Every recurring expense by due day, each with its `lastAmount`. */
export const listRecurring = () =>
    api.get<RecurringExpense[]>('/admin/recurring-expenses').then((res) => res.data)

/** One recurring expense with its latest months' history. */
export const getRecurring = (id: number) =>
    api.get<RecurringExpense>(`/admin/recurring-expenses/${id}`).then((res) => res.data)

export const createRecurring = (body: RecurringInput) =>
    api.post<RecurringExpense>('/admin/recurring-expenses', body).then((res) => res.data)

export const updateRecurring = (id: number, body: Partial<RecurringInput>) =>
    api
        .patch<RecurringExpense>(`/admin/recurring-expenses/${id}`, body)
        .then((res) => res.data)

/** Deletes a recurring expense and its history; paid expenses stay. */
export const deleteRecurring = (id: number) =>
    api.delete(`/admin/recurring-expenses/${id}`).then(() => undefined)

export interface PayRecurringInput {
    month: string
    spentOn?: string
    lineTotal: number
    note?: string | null
}

/** Records the real amount paid for a month (creates the expense). 409 if already answered. */
export const payRecurring = (id: number, body: PayRecurringInput) =>
    api
        .post<{ occurrence: RecurringOccurrence; expense: Expense }>(
            `/admin/recurring-expenses/${id}/pay`,
            body,
        )
        .then((res) => res.data)

/** Marks a month as not needed. 409 if already answered. */
export const skipRecurring = (
    id: number,
    body: { month: string; note?: string | null },
) =>
    api
        .post<RecurringOccurrence>(`/admin/recurring-expenses/${id}/skip`, body)
        .then((res) => res.data)

/** Undoes a skip so the month is due again. 409 for a paid month. */
export const undoSkip = (id: number, month: string) =>
    api
        .delete(`/admin/recurring-expenses/${id}/occurrences/${month}`)
        .then(() => undefined)

/** The budget of a `YYYY-MM` month (empty items when none is set). */
export const getBudget = (month: string) =>
    api.get<MonthBudget>('/admin/budgets', { params: { month } }).then((res) => res.data)

/** Replaces a month's whole budget. An empty list clears it. */
export const saveBudget = (
    month: string,
    items: { categoryId: number; amount: number; note?: string | null }[],
) => api.put<MonthBudget>(`/admin/budgets/${month}`, { items }).then((res) => res.data)

/** Starts a month with last month's budget. 409 if it has one, 404 if last month has none. */
export const copyPreviousBudget = (month: string) =>
    api.post<MonthBudget>(`/admin/budgets/${month}/copy-previous`).then((res) => res.data)
