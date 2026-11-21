'use client'

import { EditOutlined, PlusOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Spin, Tag } from 'antd'
import { useState } from 'react'
import { deleteCategory, listCategories } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import type { ExpenseCategory } from '@/types/expense'
import { Panel } from '../Panel'
import { catalogKeys, useRefreshCatalog } from './catalog-queries'
import { CategoryFormModal } from './CategoryFormModal'
import { ConfirmDeleteButton } from './ConfirmDeleteButton'

/** `undefined` = closed, `null` = adding, a category = editing it. */
type Editing = ExpenseCategory | null | undefined

/** Every category, hidden ones included, with add, edit and delete. */
export const CategoriesPanel = () => {
    const [editing, setEditing] = useState<Editing>(undefined)
    const refresh = useRefreshCatalog()
    const query = useQuery({
        queryKey: catalogKeys.categories,
        queryFn: () => listCategories(),
    })

    const renderBody = () => {
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        if (query.isPending)
            return (
                <div className="flex justify-center py-6">
                    <Spin />
                </div>
            )
        if (query.data.length === 0)
            return (
                <p className="m-0 text-sm text-zinc-500">
                    No categories yet. Start with a few like বাজার, বাসা, বিল.
                </p>
            )
        return (
            <ul className="m-0 flex list-none flex-col divide-y divide-zinc-100 p-0">
                {query.data.map((category) => (
                    <li
                        key={category.id}
                        className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                    >
                        <span className="flex min-w-0 items-center gap-2">
                            <span
                                className={`truncate text-sm ${category.isActive ? 'text-zinc-950' : 'text-zinc-400'}`}
                            >
                                {category.name}
                            </span>
                            {!category.isActive && <Tag>Hidden</Tag>}
                        </span>
                        <span className="flex shrink-0 items-center">
                            <Button
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                aria-label={`Edit ${category.name}`}
                                onClick={() => setEditing(category)}
                            />
                            <ConfirmDeleteButton
                                name={category.name}
                                onDelete={() => deleteCategory(category.id)}
                                onDeleted={refresh}
                            />
                        </span>
                    </li>
                ))}
            </ul>
        )
    }

    return (
        <Panel
            title="Categories"
            extra={
                <Button
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={() => setEditing(null)}
                >
                    Add
                </Button>
            }
        >
            {renderBody()}
            {editing !== undefined && (
                <CategoryFormModal
                    category={editing ?? undefined}
                    onClose={() => setEditing(undefined)}
                />
            )}
        </Panel>
    )
}
