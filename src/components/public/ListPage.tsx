import type { ReactNode } from 'react'
import { Container, PageHeader } from './Container'

/** A list with its title and search on the tinted band. */
export const ListPage = ({
    title,
    search,
    children,
}: {
    title: string
    search: ReactNode
    children: ReactNode
}) => (
    <>
        <PageHeader className="flex flex-col gap-5 py-9 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:py-14">
            <h1 className="text-[2.375rem] leading-tight font-bold lg:text-[3.25rem]">
                {title}
            </h1>
            <div className="w-full lg:max-w-[520px]">{search}</div>
        </PageHeader>
        <Container className="py-10 lg:py-14">{children}</Container>
    </>
)
