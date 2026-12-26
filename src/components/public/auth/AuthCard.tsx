import type { ReactNode } from 'react'
import { Container } from '../Container'

/** The page around everything about signing in: a white card on the tint. */
export const AuthCard = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="flex-1 bg-tint">
        <Container className="flex justify-center py-7 pb-12 lg:py-16">
            <section className="w-full max-w-[500px] rounded-[18px] border border-line bg-white p-6 sm:p-10">
                <h1 className="text-[2rem] leading-tight font-bold">{title}</h1>
                {children}
            </section>
        </Container>
    </div>
)

/** What went wrong, above a form. */
export const AuthAlert = ({ children }: { children: ReactNode }) => (
    <p role="alert" className="mt-4 rounded-[10px] bg-warn-soft px-4 py-3 text-warn">
        {children}
    </p>
)

/** Other ways to go, at the bottom of the card. */
export const AuthFooter = ({ children }: { children: ReactNode }) => (
    <div className="mt-6 space-y-1 border-t border-line pt-5 text-base text-soft">
        {children}
    </div>
)
