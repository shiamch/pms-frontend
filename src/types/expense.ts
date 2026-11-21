/**
 * Types for the expense API (`/api/v1/admin/expense-*`, `/expenses`, ...).
 * Every money value is an integer amount of poisha: ৳125.50 is `12550`.
 * Months are `YYYY-MM` strings and dates are `YYYY-MM-DD` strings.
 */

/** A row of the expense list: one expense with its item count and total. */
export interface ExpenseSummary {
    id: number
    spentOn: string
    note: string | null
    itemCount: number
    total: number
    createdAt: string
}

/** A recurring expense with no answer (paid or skipped) for the month yet. */
export interface PendingRecurring {
    id: number
    productId: number
    product: string
    categoryId: number
    dueDay: number
    note: string | null
    /** Amount of the latest paid month, used as the expected cost. */
    lastAmount: number | null
}

export interface DashboardCategory {
    id: number
    name: string
    /** Null when the category has no budget this month. */
    budget: number | null
    spent: number
    upcoming: number
}

export interface ExpenseDashboard {
    month: string
    summary: {
        /** Null when no budget is set for the month. */
        budget: number | null
        spent: number
        upcoming: number
        /** budget − spent − upcoming, or null without a budget. */
        remaining: number | null
    }
    /** Spending from day 1 to `throughDay`, against the same days of last month. */
    comparison: {
        throughDay: number
        spent: number
        previousSpent: number
        difference: number
    }
    pendingRecurring: PendingRecurring[]
    categories: DashboardCategory[]
    daily: { date: string; total: number }[]
    recent: ExpenseSummary[]
}

export interface WeeklyReport {
    month: string
    total: number
    /** Saturday-to-Friday weeks, cut at the month's edges. */
    weeks: { start: string; end: string; total: number }[]
}

/** Units a product or expense line can be measured in. Same list as the backend. */
export const UNITS = ['kg', 'g', 'L', 'ml', 'piece', 'dozen', 'packet'] as const

export type Unit = (typeof UNITS)[number]

/** A group of products ("বাজার", "বিল"). Budgets are set per category. */
export interface ExpenseCategory {
    id: number
    name: string
    /** Hidden categories stay in the history but are not offered for new entries. */
    isActive: boolean
    createdAt: string
    updatedAt: string
}

/** Anything money is spent on: "চাল", but also "বাসা ভাড়া" or "রিকশা ভাড়া". */
export interface Product {
    id: number
    name: string
    categoryId: number
    category?: ExpenseCategory
    /** Unit pre-filled when this product is added to an expense. */
    defaultUnit: Unit | null
    isActive: boolean
    createdAt: string
    updatedAt: string
}

/** One line of an expense. Money in poisha. */
export interface ExpenseItem {
    id: number
    expenseId: number
    productId: number
    product?: Product
    quantity: number
    unit: Unit | null
    unitPrice: number | null
    /** What was actually paid for this line. */
    lineTotal: number
    note: string | null
}

/** One expense (a shopping trip, a bill payment) with its lines and total. */
export interface Expense {
    id: number
    spentOn: string
    note: string | null
    items: ExpenseItem[]
    total: number
    createdAt: string
    updatedAt: string
}

export type OccurrenceStatus = 'paid' | 'skipped'

/** What happened to a recurring expense in one month. */
export interface RecurringOccurrence {
    id: number
    recurringExpenseId: number
    month: string
    status: OccurrenceStatus
    expenseItemId: number | null
    note: string | null
    createdAt: string
}

/** A monthly cost like rent or a bill. Only a reminder until a month is paid or skipped. */
export interface RecurringExpense {
    id: number
    productId: number
    product?: Product
    dueDay: number
    isActive: boolean
    note: string | null
    lastAmount: number | null
    /** Latest months first; only on the single-item read. */
    occurrences?: RecurringOccurrence[]
    createdAt: string
    updatedAt: string
}

/** A category's budget for one month. */
export interface Budget {
    id: number
    month: string
    categoryId: number
    category?: ExpenseCategory
    amount: number
    note: string | null
}

export interface MonthBudget {
    month: string
    total: number
    items: Budget[]
}
