'use client'

import { Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import content from '@/content/admin.json'
import type { BlogStatus } from '@/types/blog'
import { StatusTag } from './blogs/StatusTag'

type Row = (typeof content.recentPosts.rows)[number]

const columns: ColumnsType<Row> = [
    { title: 'Title', dataIndex: 'title' },
    {
        title: 'Status',
        dataIndex: 'status',
        width: 130,
        render: (status: string) => <StatusTag status={status as BlogStatus} />,
    },
    {
        title: 'Updated',
        dataIndex: 'updated',
        width: 140,
        render: (date: string) => <span className="text-zinc-500">{date}</span>,
    },
]

/** Recent posts table. Static rows from `src/content/admin.json` for now. */
export const RecentPosts = () => (
    <div className="overflow-hidden rounded-lg border border-zinc-200 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:uppercase [&_th]:tracking-[0.06em]">
        <Table<Row>
            rowKey="id"
            columns={columns}
            dataSource={content.recentPosts.rows}
            pagination={false}
            scroll={{ x: 560 }}
        />
    </div>
)
