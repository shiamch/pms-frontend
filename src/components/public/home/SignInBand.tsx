'use client'

import Link from 'next/link'
import { loginHref } from '@/lib/student/login-href'
import { useStudent } from '@/lib/student/StudentProvider'
import { Container } from '../Container'
import { secondaryButton } from '../styles'

/** Says what an account is good for. A signed-in student does not see it. */
export const SignInBand = () => {
    const { student } = useStudent()
    if (student) return null
    return (
        <Container className="pb-20">
            <div className="flex flex-wrap items-center justify-between gap-x-14 gap-y-6 rounded-[18px] bg-ink p-7 text-white lg:p-12">
                <div className="min-w-0 flex-[1_1_20rem]">
                    <h2 className="text-[1.75rem] leading-snug font-bold">
                        কোথায় থেমেছিলেন, মনে থাকবে
                    </h2>
                    <p className="mt-2 text-[#c5ceda]">
                        Sign in করলে শেষ করা lesson-গুলো জমা থাকে। না করলেও সব পড়তে পারবেন।
                    </p>
                </div>
                <Link href={loginHref('/')} className={`${secondaryButton} text-ink`}>
                    Sign in করুন
                </Link>
            </div>
        </Container>
    )
}
