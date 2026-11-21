import { describe, expect, it } from 'vitest'
import type { Expense } from '@/types/expense'
import {
    computedLineTotal,
    formTotal,
    toFormValues,
    toInput,
} from './expense-form-values'

const expense: Expense = {
    id: 7,
    spentOn: '2026-11-21',
    note: 'কারওয়ান বাজার',
    total: 52500,
    createdAt: '',
    updatedAt: '',
    items: [
        {
            id: 70,
            expenseId: 7,
            productId: 1,
            quantity: 5,
            unit: 'kg',
            unitPrice: 7500,
            lineTotal: 37500,
            note: null,
        },
        {
            id: 71,
            expenseId: 7,
            productId: 2,
            quantity: 1,
            unit: null,
            unitPrice: null,
            lineTotal: 15000,
            note: null,
        },
    ],
}

describe('expense form values', () => {
    it('starts a new expense today with one empty line', () => {
        expect(toFormValues('2026-11-22')).toEqual({
            spentOn: '2026-11-22',
            note: '',
            items: [{ quantity: 1 }],
        })
    })

    it('shows money in taka and keeps line ids', () => {
        const values = toFormValues('2026-11-22', expense)

        expect(values.items[0]).toEqual({
            id: 70,
            productId: 1,
            quantity: 5,
            unit: 'kg',
            unitPrice: 75,
            lineTotal: 375,
        })
        expect(values.items[1]?.unitPrice).toBeUndefined()
    })

    it('sends money in poisha and blanks as null, round-tripping an expense', () => {
        const input = toInput(toFormValues('2026-11-22', expense))

        expect(input).toEqual({
            spentOn: '2026-11-21',
            note: 'কারওয়ান বাজার',
            items: [
                {
                    id: 70,
                    productId: 1,
                    quantity: 5,
                    unit: 'kg',
                    unitPrice: 7500,
                    lineTotal: 37500,
                },
                {
                    id: 71,
                    productId: 2,
                    quantity: 1,
                    unit: null,
                    unitPrice: null,
                    lineTotal: 15000,
                },
            ],
        })
    })

    it('rounds taka with poisha safely (0.1 + 0.2 style errors)', () => {
        const input = toInput({
            spentOn: '2026-11-22',
            items: [{ productId: 1, lineTotal: 19.99 }],
        })
        expect(input.items[0]?.lineTotal).toBe(1999)
        expect(input.note).toBeNull()
    })

    it('computes quantity × price and the running total', () => {
        expect(computedLineTotal({ quantity: 1.5, unitPrice: 75 })).toBe(112.5)
        expect(computedLineTotal({ quantity: 2 })).toBeUndefined()
        expect(formTotal([{ lineTotal: 375 }, { lineTotal: 150 }, {}])).toBe(525)
    })
})
