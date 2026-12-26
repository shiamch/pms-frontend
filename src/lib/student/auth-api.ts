import { env } from '@/lib/env'
import type { Student } from '@/types/student'

// Longer than other requests: signing up waits for the mail to be handed over.
const TIMEOUT_MS = 20_000

/** The backend refused, or could not be reached (`status` 0). */
export class AuthRequestError extends Error {
    constructor(
        readonly status: number,
        /** The field the backend refused, if it named one. */
        readonly field?: string,
    ) {
        super(`Sign-in request failed: ${status}`)
        this.name = 'AuthRequestError'
    }
}

/** What someone types to sign up. */
export interface SignUpInput {
    firstName: string
    lastName: string
    email: string
    password: string
}

const refusedField = async (response: Response) => {
    const body = (await response.json().catch(() => null)) as {
        errors?: { type?: string; path?: string }[]
    } | null
    const [error] = body?.errors ?? []
    return error?.type === 'field' ? error.path : undefined
}

const post = async (path: string, body: object = {}) => {
    const response = await fetch(`${env.publicBackendApiUrl}/student-auth${path}`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch(() => {
        throw new AuthRequestError(0)
    })
    if (!response.ok)
        throw new AuthRequestError(response.status, await refusedField(response))
    return response
}

const postForStudent = async (path: string, body: object): Promise<Student> => {
    const response = await post(path, body)
    const { student } = (await response.json()) as { student: Student }
    return student
}

/** Asks for a new account. The backend mails a code. */
export const signUp = async (input: SignUpInput): Promise<void> => {
    await post('/signup', input)
}

/** Creates the account with the code from the mail, and signs in. */
export const verifySignUp = (code: string) => postForStudent('/signup/verify', { code })

/** Mails a new code for the signup or password this browser asked for. */
export const resendCode = async (): Promise<void> => {
    await post('/code/resend')
}

/** Signs in with an email and a password. */
export const signIn = (email: string, password: string) =>
    postForStudent('/signin', { email, password })

/** Asks for a new password. A code is mailed if the email has an account. */
export const forgotPassword = async (email: string): Promise<void> => {
    await post('/password/forgot', { email })
}

/** Sets a new password with the code from the mail, and signs in. */
export const resetPassword = (code: string, password: string) =>
    postForStudent('/password/reset', { code, password })
