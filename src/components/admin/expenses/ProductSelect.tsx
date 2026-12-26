'use client'

import { PlusOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Button, Divider, Select } from 'antd'
import { useState } from 'react'
import { listProducts } from '@/lib/admin/expenses-api'
import { useDebouncedValue } from '@/lib/admin/use-debounced-value'
import type { Product } from '@/types/expense'
import { catalogKeys } from './catalog/catalog-queries'
import { ProductFormModal } from './catalog/ProductFormModal'

/**
 * Searchable product picker. Searches shown products on the server as you
 * type, and can add a new product (named after the search) without leaving
 * the form. `known` lists products that must always be selectable, such as
 * the ones an expense already uses (even if hidden since).
 */
export const ProductSelect = ({
    value,
    onChange,
    known = [],
    id,
    status,
}: {
    value?: number
    onChange?: (id: number, product: Product) => void
    known?: Product[]
    id?: string
    status?: 'error'
}) => {
    const [search, setSearch] = useState('')
    const [open, setOpen] = useState(false)
    const [adding, setAdding] = useState<string | null>(null)
    const [created, setCreated] = useState<Product[]>([])
    const q = useDebouncedValue(search.trim(), 300)

    const params = { currentPage: 1, perPage: 20, isActive: true, ...(q ? { q } : {}) }
    const query = useQuery({
        queryKey: [...catalogKeys.products, params],
        queryFn: () => listProducts(params),
    })

    // Server results first, then products this picker must keep showing.
    const byId = new Map<number, Product>()
    for (const product of [...(query.data?.data ?? []), ...known, ...created]) {
        if (!byId.has(product.id)) byId.set(product.id, product)
    }
    const products = [...byId.values()]

    const select = (product: Product) => onChange?.(product.id, product)

    return (
        <>
            <Select<number>
                id={id}
                status={status}
                value={value}
                placeholder="Pick or search a product"
                open={open}
                onOpenChange={setOpen}
                showSearch={{
                    // Filtering happens on the server.
                    filterOption: false,
                    onSearch: setSearch,
                    searchValue: search,
                }}
                loading={query.isFetching}
                options={products.map((p) => ({
                    value: p.id,
                    label: p.name,
                }))}
                onChange={(productId) => {
                    const product = byId.get(productId)
                    if (product) select(product)
                }}
                notFoundContent={query.isFetching ? 'Searching…' : 'No product found'}
                popupRender={(menu) => (
                    <>
                        {menu}
                        <Divider style={{ margin: '4px 0' }} />
                        <Button
                            type="text"
                            block
                            icon={<PlusOutlined />}
                            // Keep focus in the select, or it closes the list on
                            // mouse down and the click never reaches this button.
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                                // Close the list so it does not float over the dialog.
                                setOpen(false)
                                setAdding(search.trim())
                            }}
                            className="!justify-start"
                        >
                            {search.trim()
                                ? `Add “${search.trim()}”`
                                : 'Add a new product'}
                        </Button>
                    </>
                )}
            />
            {adding !== null && (
                <ProductFormModal
                    initialName={adding}
                    onClose={() => setAdding(null)}
                    onSaved={(product) => {
                        setCreated((list) => [...list, product])
                        setSearch('')
                        select(product)
                    }}
                />
            )}
        </>
    )
}
