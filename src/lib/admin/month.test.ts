import { describe, expect, it } from 'vitest'
import { currentMonth, formatDay, formatMonth, ordinalDay, shiftMonth } from './month'

describe('month helpers', () => {
    it('uses Dhaka time (UTC+6) for the current month', () => {
        // 20:00 UTC on 30 Nov is already 1 Dec in Dhaka.
        expect(currentMonth(new Date('2026-11-30T20:00:00Z'))).toBe('2026-12')
        expect(currentMonth(new Date('2026-11-30T17:59:00Z'))).toBe('2026-11')
    })

    it('moves across year boundaries', () => {
        expect(shiftMonth('2026-01', -1)).toBe('2025-12')
        expect(shiftMonth('2026-12', 1)).toBe('2027-01')
        expect(shiftMonth('2026-11', 0)).toBe('2026-11')
    })

    it('formats months, days and ordinals', () => {
        expect(formatMonth('2026-11')).toBe('November 2026')
        expect(formatDay('2026-11-03')).toBe('Nov 3')
        expect(
            ['1', '2', '3', '4', '11', '12', '13', '21', '22'].map((d) =>
                ordinalDay(Number(d)),
            ),
        ).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd'])
    })
})
