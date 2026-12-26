import { describe, expect, it } from 'vitest'
import { coverArt } from './cover-art'

describe('coverArt', () => {
    it.each([
        ['JavaScript Basics', 'js'],
        ['TypeScript', 'ts'],
        ['Node.js দিয়ে API', 'node'],
        ['React শুরু থেকে', 'react'],
        ['HTML ও CSS', 'html'],
        ['Git ও GitHub', 'git'],
        ['GitHub', 'git'],
        ['Digital design', 'book'],
        ['রান্না শেখা', 'book'],
        ['', 'book'],
    ])('draws %s as %s', (title, art) => {
        expect(coverArt(title)).toBe(art)
    })
})
