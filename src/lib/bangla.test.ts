import { describe, expect, it } from 'vitest'
import { bnDate, bnNumber } from './bangla'

describe('bnNumber', () => {
    it('writes Bangla digits', () => {
        expect(bnNumber(57)).toBe('৫৭')
        expect(bnNumber(0)).toBe('০')
    })
})

describe('bnDate', () => {
    it('writes the UTC date in Bangla', () => {
        expect(bnDate('2026-12-20T20:00:00Z')).toBe('২০ ডিসেম্বর, ২০২৬')
    })
})
