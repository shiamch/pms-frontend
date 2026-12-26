'use client'

import { useCallback, useEffect, type ReactNode } from 'react'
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
}

interface StudentState {
    student: Student | null
    /** False until the backend has said who is signed in, or failed to. */
    ready: boolean
    /** Progress per course slug. */
    courses: Map<string, CourseEntry>
}

const UNKNOWN: StudentState = { student: null, ready: false, courses: new Map() }
const SIGNED_OUT: StudentState = { ...UNKNOWN, ready: true }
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

const loadStudent = async () => {
    // Not reaching the backend counts as signed out: reading goes on as usual.
    const student = await getStudent().catch(() => null)
    setState({ ...SIGNED_OUT, student })
}

let started = false
const loadStudentOnce = () => {
    if (started) return
    started = true
    void loadStudent()
}

// The browser can bring back a whole page from before a sign-in or sign-out.
const reloadWhenRestored = ({ persisted }: PageTransitionEvent) => {
    if (!persisted) return
    setState(UNKNOWN)
    void loadStudent()
}

const loadProgress = async (student: Student, slug: string) => {
    // A hidden page that returns still holds the student from when it was hidden.
    if (!isCurrent(student)) return
    const status = getState().courses.get(slug)?.status
    if (status === 'loading' || status === 'loaded') return

    updateCourse(slug, { status: 'loading' })
    try {
        const completed = new Set(await getProgress(slug))
        if (isCurrent(student)) updateCourse(slug, { status: 'loaded', completed })
    } catch (error) {
        if (!isCurrent(student)) return
        if (error instanceof SignedOutError) setState(SIGNED_OUT)
        else updateCourse(slug, { status: 'failed' })
    }
}

const saveCompletion = async (slug: string, lessonId: number, done: boolean) => {
    const { student } = getState()
    if (!student) throw new SignedOutError()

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

/** Ends the session. Rejects, and stays signed in, when the backend fails. */
const signOut = async () => {
    await logoutStudent()
    setState(SIGNED_OUT)
}

/** Loads the signed-in student in the browser, once per page load. */
export const StudentProvider = ({ children }: { children: ReactNode }) => {
    useEffect(() => {
        loadStudentOnce()
        window.addEventListener('pageshow', reloadWhenRestored)
        return () => window.removeEventListener('pageshow', reloadWhenRestored)
    }, [])
    return children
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
