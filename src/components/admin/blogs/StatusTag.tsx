import { Tag } from 'antd'
import type { BlogStatus } from '@/types/blog'

const pill = { borderRadius: 999, border: 0, fontWeight: 600, paddingInline: 10 }

/** Pill-shaped tag for a post status: green for published, amber for draft. */
export const StatusTag = ({ status }: { status: BlogStatus }) =>
    status === 'published' ? (
        <Tag style={{ ...pill, background: '#ecfdf3', color: '#15803d' }}>Published</Tag>
    ) : (
        <Tag style={{ ...pill, background: '#fefce8', color: '#a16207' }}>Draft</Tag>
    )
