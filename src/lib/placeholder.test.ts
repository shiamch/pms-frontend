import { connection } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { deferPlaceholder, PLACEHOLDER_SLUG } from './placeholder'

vi.mock('next/server', () => ({ connection: vi.fn() }))

describe('deferPlaceholder', () => {
    afterEach(() => vi.mocked(connection).mockClear())

    it('waits for a real request before the placeholder is used', async () => {
        await deferPlaceholder(PLACEHOLDER_SLUG)
        expect(connection).toHaveBeenCalledOnce()
    })

    it('leaves real slugs alone', async () => {
        await deferPlaceholder('বাংলা-কোর্স')
        expect(connection).not.toHaveBeenCalled()
    })
})
