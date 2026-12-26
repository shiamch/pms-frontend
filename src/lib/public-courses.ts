import { cacheLife, cacheTag } from 'next/cache'
import { getJson, PAGE_SIZE } from '@/lib/public-api'
import type { Paginated } from '@/types/blog'
import type { CourseDetail, CourseSummary, PublicLesson } from '@/types/course'

// Slugs come in decoded and are encoded here, exactly once.
const coursePath = (slug: string) => `/courses/${encodeURIComponent(slug)}`

// Must run inside a 'use cache' function, so cacheLife applies to it.
const getOne = async <T>(path: string): Promise<T | null | 'error'> => {
    const result = await getJson<T>(path)
    if (result.ok) {
        cacheLife('minutes')
        return result.data
    }
    cacheLife('seconds')
    return result.status === 404 ? null : 'error'
}

/**
 * Lists published courses for visitors, newest first. Returns null when the
 * backend fails. Cached like the blog list.
 */
export const listPublishedCourses = async ({
    page = 1,
    q,
}: {
    page?: number
    q?: string
}): Promise<Paginated<CourseSummary> | null> => {
    'use cache'
    cacheTag('courses')
    const params = new URLSearchParams({
        currentPage: String(page),
        perPage: String(PAGE_SIZE),
    })
    const query = q?.trim()
    if (query) params.set('q', query)

    const result = await getJson<Paginated<CourseSummary>>(`/courses?${params}`)
    if (!result.ok) {
        cacheLife('seconds')
        return null
    }
    cacheLife('minutes')
    return result.data
}

/**
 * Gets one published course and its outline by its decoded slug.
 * Returns null when it does not exist, or 'error' when the backend fails.
 */
export const getPublishedCourse = async (
    slug: string,
): Promise<CourseDetail | null | 'error'> => {
    'use cache'
    cacheTag('courses', `course:${slug}`)
    return getOne<CourseDetail>(coursePath(slug))
}

/**
 * Gets one published lesson with its content by decoded slugs.
 * Returns null when it does not exist, or 'error' when the backend fails.
 */
export const getPublishedLesson = async (
    courseSlug: string,
    lessonSlug: string,
): Promise<PublicLesson | null | 'error'> => {
    'use cache'
    cacheTag('courses', `course:${courseSlug}`)
    return getOne<PublicLesson>(
        `${coursePath(courseSlug)}/lessons/${encodeURIComponent(lessonSlug)}`,
    )
}
