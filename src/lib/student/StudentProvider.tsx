'use client'

import { usePathname } from 'next/navigation'
import { Suspense, useCallback, useEffect, type ReactNode } from 'react'
import { create } from 'zustand'
import type { Student } from '@/types/student'
import {
    completeLesson,
    getProgress,
    getStudent,
    logoutStudent,
    SignedOutError,
    uncompleteLesson,
} from './student-api'

interface CourseEntry {
    status: 'loading' | 'loaded' | 'failed'
    completed: Set<number>
    request?: Promise<void>
}

interface StudentState {
    student: Student | null
    /** False until the backend has said who is signed in, or failed to. */
    ready: boolean
    /** The backend could not say who is signed in. Shown as signed out. */
    failed: boolean
    /** Progress per course slug. */
    courses: Map<string, CourseEntry>
}

const UNKNOWN: StudentState = {
    student: null,
    ready: false,
    failed: false,
    courses: new Map(),
}
const SIGNED_OUT: StudentState = { ...UNKNOWN, ready: true }
const LOOKUP_FAILED: StudentState = { ...SIGNED_OUT, failed: true }
const NO_PROGRESS: CourseEntry = { status: 'loading', completed: new Set() }

// A store outside React, because the public and reader layouts, and the pages
// Next.js keeps hidden, must all show the same state. The server never fills it.
const useStudentStore = create<StudentState>()(() => UNKNOWN)
const { getState, setState } = useStudentStore

const isCurrent = (student: Student) => getState().student === student

const updateCourse = (slug: string, change: Partial<CourseEntry>) => {
    const entry = { ...(getState().courses.get(slug) ?? NO_PROGRESS), ...change }
    setState({ courses: new Map(getState().courses).set(slug, entry) })
}

const markLesson = (slug: string, lessonId: number, done: boolean) => {
    const completed = new Set(getState().courses.get(slug)?.completed)
    if (done) completed.add(lessonId)
    else completed.delete(lessonId)
    updateCourse(slug, { completed })
}

const lookUpStudent = async (): Promise<StudentState> => {
    try {
        return { ...SIGNED_OUT, student: await getStudent() }
    } catch (error) {
        return error instanceof SignedOutError ? SIGNED_OUT : LOOKUP_FAILED
    }
}

let lookup: Promise<void> | null = null
const loadStudent = () => {
    const request = lookUpStudent().then((state) => {
        // A newer lookup has taken over.
        if (lookup !== request) return
        lookup = null
        setState(state)
    })
    lookup = request
    return request
}

/** Asks who is signed in, unless that is known. Callers share one request. */
const ensureStudent = async () => {
    const { ready, failed } = getState()
    if (ready && !failed) return
    await (lookup ?? loadStudent())
}

// The browser can bring back a whole page from before a sign-in or sign-out.
const reloadWhenRestored = ({ persisted }: PageTransitionEvent) => {
    if (!persisted) return
    setState(UNKNOWN)
    void loadStudent()
}

const fetchProgress = async (student: Student, slug: string) => {
    try {
        const completed = new Set(await getProgress(slug))
        if (isCurrent(student)) updateCourse(slug, { status: 'loaded', completed })
    } catch (error) {
        if (!isCurrent(student)) return
        if (error instanceof SignedOutError) setState(SIGNED_OUT)
        else updateCourse(slug, { status: 'failed' })
    }
}

/** Loads the progress of a course, unless it is there. Callers share one request. */
const loadProgress = async (student: Student, slug: string) => {
    // A hidden page that returns still holds the student from when it was hidden.
    if (!isCurrent(student)) return
    const entry = getState().courses.get(slug)
    if (entry && entry.status !== 'failed') return entry.request

    const request = fetchProgress(student, slug)
    updateCourse(slug, { status: 'loading', request })
    await request
}

/** The signed-in student, asking again if the last lookup failed. */
const requireStudent = async () => {
    await ensureStudent()
    const { student, failed } = getState()
    if (failed) throw new Error('Could not find out who is signed in')
    if (!student) throw new SignedOutError()
    return student
}

const saveCompletion = async (slug: string, lessonId: number, done: boolean) => {
    const student = await requireStudent()
    // Right after a repeated lookup, progress is still on its way and would
    // overwrite the mark.
    if (getState().courses.get(slug)?.status !== 'failed')
        await loadProgress(student, slug)
    if (!isCurrent(student)) throw new SignedOutError()

    markLesson(slug, lessonId, done)
    try {
        await (done ? completeLesson(lessonId) : uncompleteLesson(lessonId))
    } catch (error) {
        if (!isCurrent(student)) throw error
        if (error instanceof SignedOutError) setState(SIGNED_OUT)
        else markLesson(slug, lessonId, !done)
        throw error
    }
}

/** Shows a student who just signed in, without the progress of anyone before. */
export const signedIn = (student: Student) => {
    // A lookup from before the sign-in would say that nobody is there.
    lookup = null
    setState({ ...SIGNED_OUT, student })
}

/** Ends the session. Rejects, and stays signed in, when the backend fails. */
const signOut = async () => {
    await logoutStudent()
    setState(SIGNED_OUT)
}

// Asks on the first page, and again on the next one only if that failed.
const StudentLoader = () => {
    const pathname = usePathname()
    useEffect(() => {
        void ensureStudent()
    }, [pathname])
    return null
}

/**
 * Loads the signed-in student in the browser, once per page load. A failed
 * lookup is repeated on the next navigation.
 */
export const StudentProvider = ({ children }: { children: ReactNode }) => {
    useEffect(() => {
        window.addEventListener('pageshow', reloadWhenRestored)
        return () => window.removeEventListener('pageshow', reloadWhenRestored)
    }, [])
    return (
        <>
            {/* The path is not known while a dynamic page is prerendered. */}
            <Suspense>
                <StudentLoader />
            </Suspense>
            {children}
        </>
    )
}

/** Who is signed in. `student` means nothing until `ready` is true. */
export const useStudent = () => {
    const student = useStudentStore((state) => state.student)
    const ready = useStudentStore((state) => state.ready)
    return { student, ready, signOut }
}

/**
 * The signed-in student's completed lessons of a course, shared by every
 * component that shows them. `setCompleted` shows the change at once, and
 * takes it back and rejects when saving fails.
 */
export const useCourseProgress = (slug: string) => {
    const student = useStudentStore((state) => state.student)
    const { status, completed } = useStudentStore(
        (state) => state.courses.get(slug) ?? NO_PROGRESS,
    )

    useEffect(() => {
        if (student) void loadProgress(student, slug)
    }, [student, slug])

    const setCompleted = useCallback(
        (lessonId: number, done: boolean) => saveCompletion(slug, lessonId, done),
        [slug],
    )
    return { status, completed, setCompleted }
}
