import { describe, expect, it } from 'vitest'
import { progressOf } from './progress'

describe('progressOf', () => {
    it('ignores completed lessons that are not in the outline', () => {
        expect(progressOf([1, 2], new Set([1, 2, 99]))).toEqual({
            done: 2,
            total: 2,
            percent: 100,
        })
    })

    it('is zero for a course without lessons', () => {
        expect(progressOf([], new Set())).toEqual({ done: 0, total: 0, percent: 0 })
    })

    it('never rounds up to 100% before the last lesson is done', () => {
        const ids = Array.from({ length: 200 }, (_, index) => index)
        expect(progressOf(ids, new Set(ids.slice(1))).percent).toBe(99)
    })
})
