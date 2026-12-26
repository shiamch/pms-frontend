'use client'

import { App } from 'antd'
import { useEffect } from 'react'
import { useRefreshFailures } from '@/lib/admin/refresh-site'

/** Warns when a change was saved but the public pages could not be refreshed. */
export const SiteRefreshNotice = () => {
    const { message } = App.useApp()
    useEffect(
        () =>
            useRefreshFailures.subscribe(() => {
                message.warning({
                    key: 'site-refresh',
                    content: 'Saved, but the site may take up to an hour to show it.',
                    duration: 8,
                })
            }),
        [message],
    )
    return null
}
