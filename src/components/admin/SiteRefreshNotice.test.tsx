import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { refreshSite } from '@/lib/admin/refresh-site'
import { AdminProviders } from './AdminProviders'
import { SiteRefreshNotice } from './SiteRefreshNotice'

afterEach(() => vi.unstubAllGlobals())

it('warns when a saved change could not refresh the site', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    render(
        <AdminProviders>
            <SiteRefreshNotice />
        </AdminProviders>,
    )
    await act(() => refreshSite('courses'))
    expect(
        await screen.findByText('Saved, but the site may take up to an hour to show it.'),
    ).toBeInTheDocument()
})
