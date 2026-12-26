'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useStudent } from '@/lib/student/StudentProvider'
import { primaryButton } from '../styles'

/** Shows `children` to visitors, and a way onward to who is signed in. */
export const SignedInGate = ({
    returnTo,
    children,
}: {
    /** Already checked with `safeReturnTo`. */
    returnTo: string
    children: ReactNode
}) => {
    const { student } = useStudent()
    if (!student) return children
    return (
        <>
            <p className="mt-2 mb-6 break-words">
                আপনি <strong>{student.name}</strong> নামে sign in করা আছেন।
            </p>
            <Link href={returnTo} className={`${primaryButton} w-full`}>
                চালিয়ে যান
            </Link>
        </>
    )
}
