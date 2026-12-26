'use client'

import { EditOutlined, PlusOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Button, Input, Pagination, Select, Spin, Tag } from 'antd'
import { useState } from 'react'
import { deleteProduct, listCategories, listProducts } from '@/lib/admin/expenses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { useDebouncedValue } from '@/lib/admin/use-debounced-value'
import type { Product } from '@/types/expense'
import { Panel } from '../Panel'
import { catalogKeys, useRefreshCatalog } from './catalog-queries'
import { ConfirmDeleteButton } from './ConfirmDeleteButton'
import { ProductFormModal } from './ProductFormModal'

const PER_PAGE = 20

type Visibility = 'all' | 'visible' | 'hidden'

const visibilityParam: Record<Visibility, boolean | undefined> = {
    all: undefined,
    visible: true,
    hidden: false,
}

/** `undefined` = closed, `null` = adding, a product = editing it. */
type Editing = Product | null | undefined

/** Products with search, category and visibility filters, add, edit and delete. */
export const ProductsPanel = () => {
    const [q, setQ] = useState('')
    const [categoryId, setCategoryId] = useState<number | undefined>()
    const [visibility, setVisibility] = useState<Visibility>('all')
    const [page, setPage] = useState(1)
    const [editing, setEditing] = useState<Editing>(undefined)
    const debouncedQ = useDebouncedValue(q.trim(), 400)
    const refresh = useRefreshCatalog()

    // Any filter change starts again from the first page.
    const [lastFilters, setLastFilters] = useState({ debouncedQ, categoryId, visibility })
    if (
        lastFilters.debouncedQ !== debouncedQ ||
        lastFilters.categoryId !== categoryId ||
        lastFilters.visibility !== visibility
    ) {
        setLastFilters({ debouncedQ, categoryId, visibility })
        setPage(1)
    }

    const params = {
        currentPage: page,
        perPage: PER_PAGE,
        ...(debouncedQ ? { q: debouncedQ } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(visibility !== 'all' ? { isActive: visibilityParam[visibility] } : {}),
    }
    const query = useQuery({
        queryKey: [...catalogKeys.products, params],
        queryFn: () => listProducts(params),
        placeholderData: keepPreviousData,
    })
    const categories = useQuery({
        queryKey: catalogKeys.categories,
        queryFn: () => listCategories(),
    })

    const products = query.data?.data ?? []
    const total = query.data?.total ?? 0
    const filtered = Boolean(debouncedQ || categoryId) || visibility !== 'all'

    const renderBody = () => {
        if (query.isError)
            return <Alert type="error" showIcon title={getErrorMessage(query.error)} />
        if (query.isPending)
            return (
                <div className="flex justify-center py-6">
                    <Spin />
                </div>
            )
        if (products.length === 0)
            return (
                <p className="m-0 text-sm text-zinc-500">
                    {filtered
                        ? 'No products match your filters.'
                        : 'No products yet. Add the things you buy or pay for: চাল, ডিম, বাসা ভাড়া…'}
                </p>
            )
        return (
            <ul
                className={`m-0 flex list-none flex-col divide-y divide-zinc-100 p-0 ${query.isPlaceholderData ? 'opacity-60' : ''}`}
            >
                {products.map((product) => (
                    <li
                        key={product.id}
                        className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                    >
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span
                                    className={`truncate text-sm ${product.isActive ? 'text-zinc-950' : 'text-zinc-400'}`}
                                >
                                    {product.name}
                                </span>
                                {!product.isActive && <Tag>Hidden</Tag>}
                            </div>
                            <div className="text-xs text-zinc-500">
                                {product.category?.name}
                                {product.defaultUnit && ` · ${product.defaultUnit}`}
                            </div>
                        </div>
                        <span className="flex shrink-0 items-center">
                            <Button
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                aria-label={`Edit ${product.name}`}
                                onClick={() => setEditing(product)}
                            />
                            <ConfirmDeleteButton
                                name={product.name}
                                onDelete={() => deleteProduct(product.id)}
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
            title="Products"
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
            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
                <Input.Search
                    allowClear
                    aria-label="Search products"
                    placeholder="Search by name"
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                    className="sm:max-w-xs"
                />
                <Select<number | undefined>
                    aria-label="Category"
                    allowClear
                    placeholder="All categories"
                    value={categoryId}
                    onChange={setCategoryId}
                    className="sm:w-44"
                    options={(categories.data ?? []).map((c) => ({
                        value: c.id,
                        label: c.name,
                    }))}
                />
                <Select<Visibility>
                    aria-label="Visibility"
                    value={visibility}
                    onChange={setVisibility}
                    className="sm:w-36"
                    options={[
                        { value: 'all', label: 'All' },
                        { value: 'visible', label: 'Shown' },
                        { value: 'hidden', label: 'Hidden' },
                    ]}
                />
            </div>
            {renderBody()}
            {total > PER_PAGE && (
                <Pagination
                    className="mt-4 flex justify-end"
                    current={page}
                    pageSize={PER_PAGE}
                    total={total}
                    onChange={setPage}
                    showSizeChanger={false}
                    simple
                />
            )}
            {editing !== undefined && (
                <ProductFormModal
                    product={editing ?? undefined}
                    initialName={editing === null ? q.trim() : undefined}
                    onClose={() => setEditing(undefined)}
                />
            )}
        </Panel>
    )
}
