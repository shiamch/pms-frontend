'use client'

import { useRouter } from 'next/navigation'
import { signedIn } from '@/lib/student/StudentProvider'
import type { Student } from '@/types/student'
import { forgetEmail } from './pending-email'

/**
 * What every way in ends with: show the student, and go back to the page unless
 * they already went elsewhere.
 */
export const useFinishSignIn = (returnTo: string) => {
    const router = useRouter()
    return (student: Student, form: HTMLFormElement, isStillHere: () => boolean) => {
        // The page is kept hidden after leaving it, with everything in it.
        form.reset()
        forgetEmail()
        signedIn(student)
        if (isStillHere()) router.replace(returnTo)
    }
}
