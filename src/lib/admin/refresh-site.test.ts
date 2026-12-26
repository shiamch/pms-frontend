import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { thenRefresh, useRefreshFailures } from './refresh-site'

const fetchMock = vi.fn()

describe('thenRefresh', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.stubGlobal('fetch', fetchMock)
        fetchMock.mockResolvedValue({ ok: true })
        useRefreshFailures.setState({ count: 0 })
    })

    afterEach(() => vi.unstubAllGlobals())

    it('refreshes the site after the change and returns its result', async () => {
        await expect(thenRefresh('courses', Promise.resolve(7))).resolves.toBe(7)
        expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
            '/admin/revalidate',
            expect.objectContaining({ method: 'POST', body: '{"tag":"courses"}' }),
        )
        expect(useRefreshFailures.getState().count).toBe(0)
    })

    it('does nothing after a failed change', async () => {
        const change = Promise.reject(new Error('nope'))
        await expect(thenRefresh('courses', change)).rejects.toThrow('nope')
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('keeps the saved change when the refresh fails, and reports it', async () => {
        fetchMock.mockResolvedValueOnce({ ok: false })
        await expect(thenRefresh('posts', Promise.resolve('a'))).resolves.toBe('a')
        fetchMock.mockRejectedValueOnce(new TypeError('offline'))
        await expect(thenRefresh('posts', Promise.resolve('b'))).resolves.toBe('b')
        expect(useRefreshFailures.getState().count).toBe(2)
    })
})
