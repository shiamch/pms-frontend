'use client'

import { ExportOutlined, EyeOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { env } from '@/lib/env'

/**
 * Links to the preview and, once it is public, to the real page. Both open a new
 * tab, so unsaved text stays where it is.
 */
export const ViewLinks = ({
    preview,
    live,
    unsaved,
}: {
    preview: string
    /** Path of the public page; null while visitors cannot open it. */
    live: string | null
    unsaved: boolean
}) => (
    <div className="flex flex-wrap items-center gap-2">
        {unsaved && (
            <span className="text-sm text-zinc-500">
                Preview shows the last saved version.
            </span>
        )}
        <Button icon={<EyeOutlined />} href={preview} target="_blank">
            Preview
        </Button>
        {live && (
            <Button
                icon={<ExportOutlined />}
                href={`${env.siteUrl}${live}`}
                target="_blank"
            >
                View live
            </Button>
        )}
    </div>
)
