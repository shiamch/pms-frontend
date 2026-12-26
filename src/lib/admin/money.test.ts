import { describe, expect, it } from 'vitest'
import { formatTaka } from './money'

describe('formatTaka', () => {
    it('turns poisha into taka with Bangladeshi digit grouping', () => {
        expect(formatTaka(0)).toBe('৳0')
        expect(formatTaka(1500000)).toBe('৳15,000')
        expect(formatTaka(150000000)).toBe('৳15,00,000')
    })

    it('keeps poisha only when there are some', () => {
        expect(formatTaka(12550)).toBe('৳125.5')
        expect(formatTaka(12505)).toBe('৳125.05')
    })

    it('puts the minus before the taka sign', () => {
        expect(formatTaka(-210000)).toBe('-৳2,100')
    })
})
