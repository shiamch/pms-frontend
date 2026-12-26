import { vi } from 'vitest'

/** The student used by component tests. */
export const testStudent = {
    name: 'Rahim Uddin',
    email: 'rahim@example.com',
    avatarUrl: 'https://lh3.googleusercontent.com/a/photo',
}

type Answer = () => Response | Promise<Response>

/**
 * Replaces `fetch` with a small student backend. Keys are `METHOD /path` after
 * `/student`; a request without an answer fails like an unreachable backend.
 */
export const stubStudentBackend = (answers: Record<string, Answer>) => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        const key = `${init?.method ?? 'GET'} ${url.split('/student')[1]}`
        const answer = answers[key]
        if (!answer) throw new TypeError('Failed to fetch')
        return answer()
    })
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
}

/** Answer of `/student/self`. */
export const self =
    (student: typeof testStudent | null): Answer =>
    () =>
        Response.json({ student })

/** Answer of a course's progress. */
export const completed =
    (...completedLessonIds: number[]): Answer =>
    () =>
        Response.json({ completedLessonIds })

/** An empty answer with a status. */
export const status =
    (code: number): Answer =>
    () =>
        new Response(null, { status: code })
