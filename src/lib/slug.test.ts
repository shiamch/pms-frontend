import { describe, expect, it } from 'vitest'
import { decodeSlug, SLUG_PATTERN } from './slug'

describe('SLUG_PATTERN', () => {
    it.each(['আমার-কোর্স', 'node-js'])('accepts %s', (slug) => {
        expect(SLUG_PATTERN.test(slug)).toBe(true)
    })

    it.each(['a--b', '-a', 'a b'])('rejects %s', (slug) => {
        expect(SLUG_PATTERN.test(slug)).toBe(false)
    })
})

describe('decodeSlug', () => {
    it('decodes an encoded param', () => {
        expect(decodeSlug('%E0%A6%86')).toBe('আ')
    })

    it('keeps an already decoded param', () => {
        expect(decodeSlug('আ')).toBe('আ')
    })

    it('returns invalid encoding as it is', () => {
        expect(decodeSlug('%')).toBe('%')
    })
})
