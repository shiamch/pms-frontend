import { env } from '@/lib/env'
import type { Student } from '@/types/student'

const TIMEOUT_MS = 10_000

/** The backend answered that nobody is signed in (any more). */
export class SignedOutError extends Error {
    constructor() {
        super('Signed out')
        this.name = 'SignedOutError'
    }
}

const request = async (path: string, method = 'GET') => {
    const response = await fetch(`${env.publicBackendApiUrl}/student${path}`, {
        method,
        credentials: 'include',
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.status === 401) throw new SignedOutError()
    if (!response.ok) throw new Error(`Student request failed: ${response.status}`)
    return response
}

const completionPath = (lessonId: number) => `/lessons/${lessonId}/completion`

/** The signed-in student, or null. */
export const getStudent = async (): Promise<Student | null> => {
    const response = await request('/self')
    const { student } = (await response.json()) as { student: Student | null }
    return student
}

/** Ends the session of this browser. */
export const logoutStudent = async (): Promise<void> => {
    await request('/logout', 'POST')
}

/** Ids of the completed lessons of a course, by its decoded slug. */
export const getProgress = async (courseSlug: string): Promise<number[]> => {
    const response = await request(`/courses/${encodeURIComponent(courseSlug)}/progress`)
    const body = (await response.json()) as { completedLessonIds: number[] }
    return body.completedLessonIds
}

/** Marks a lesson as completed. Repeating it changes nothing. */
export const completeLesson = async (lessonId: number): Promise<void> => {
    await request(completionPath(lessonId), 'PUT')
}

/** Removes the completed mark of a lesson. */
export const uncompleteLesson = async (lessonId: number): Promise<void> => {
    await request(completionPath(lessonId), 'DELETE')
}

/** Address that starts the Google sign-in and comes back to `returnTo`. */
export const googleSignInUrl = (returnTo: string) =>
    `${env.publicBackendApiUrl}/student-auth/google?${new URLSearchParams({ returnTo })}`
