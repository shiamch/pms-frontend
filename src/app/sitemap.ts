import type { MetadataRoute } from 'next'
import { env } from '@/lib/env'
import { courseHref, flattenLessons, lessonHref } from '@/lib/course-nav'
import { listPublishedPosts } from '@/lib/public-api'
import { getPublishedCourse, listPublishedCourses } from '@/lib/public-courses'
import type { Blog, Paginated } from '@/types/blog'
import type { CourseSummary } from '@/types/course'

const MAX_PAGES = 100

const allPages = async <T>(
    list: (params: { page: number }) => Promise<Paginated<T> | null>,
) => {
    const items: T[] = []
    for (let page = 1; page <= MAX_PAGES; page += 1) {
        const result = await list({ page })
        if (!result) break
        items.push(...result.data)
        if (page * result.perPage >= result.total) break
    }
    return items
}

const postEntry = (post: Blog) => ({
    url: `${env.siteUrl}/blog/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
})

// The course itself and each of its published lessons.
const courseEntries = async ({ slug, updatedAt }: CourseSummary) => {
    const entry = {
        url: `${env.siteUrl}${courseHref(slug)}`,
        lastModified: updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
    }
    const course = await getPublishedCourse(slug)
    if (!course || course === 'error') return [entry]
    const lessons = flattenLessons(course).map((lesson) => ({
        url: `${env.siteUrl}${lessonHref(slug, lesson.slug)}`,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
    }))
    return [entry, ...lessons]
}

/** sitemap.xml with the home page, both indexes and everything published. */
const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
    const [posts, courses] = await Promise.all([
        allPages(listPublishedPosts),
        allPages(listPublishedCourses),
    ])
    const coursePages = await Promise.all(courses.map(courseEntries))
    return [
        { url: env.siteUrl, changeFrequency: 'weekly', priority: 1 },
        { url: `${env.siteUrl}/blog`, changeFrequency: 'daily', priority: 0.8 },
        { url: `${env.siteUrl}/courses`, changeFrequency: 'weekly', priority: 0.8 },
        ...coursePages.flat(),
        ...posts.map(postEntry),
    ]
}

export default sitemap
