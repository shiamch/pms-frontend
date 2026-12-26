'use client'

import { ExpensesPageHeader } from '../ExpensesPageHeader'
import { CategoriesPanel } from './CategoriesPanel'
import { ProductsPanel } from './ProductsPanel'

/** Categories and products: the lists every expense picks from. */
export const ExpenseCatalog = () => (
    <>
        <ExpensesPageHeader
            title="Categories & products"
            subtitle="What you spend on, grouped the way you budget"
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <CategoriesPanel />
            <ProductsPanel />
        </div>
    </>
)
