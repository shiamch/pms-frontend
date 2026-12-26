import { Suspense, type ReactNode } from 'react'
import { safeReturnTo } from '@/lib/student/login-href'
import { AuthCard } from './AuthCard'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

interface AuthPageProps {
    title: string
    searchParams: SearchParams
    /** Gets the checked page to return to, and the query. */
    children: (returnTo: string, params: Awaited<SearchParams>) => ReactNode
}

const Content = async ({ searchParams, children }: Omit<AuthPageProps, 'title'>) => {
    const params = await searchParams
    return children(safeReturnTo(params.returnTo), params)
}

/** A page about signing in, which leads back to `?returnTo=` when done. */
export const AuthPage = ({ title, ...content }: AuthPageProps) => (
    <AuthCard title={title}>
        <Suspense fallback={<p className="mt-2 text-muted">একটু অপেক্ষা করুন…</p>}>
            <Content {...content} />
        </Suspense>
    </AuthCard>
)
