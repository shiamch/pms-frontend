export type PublishStatus = 'draft' | 'published'

/** A course as shown in lists: no description. */
export interface CourseSummary {
    id: number
    title: string
    slug: string
    excerpt: string | null
    coverImageUrl: string | null
    status: PublishStatus
    publishedAt: string | null
    createdAt: string
    updatedAt: string
    lessonCount: number
    totalMinutes: number
}

export interface OutlineLesson {
    id: number
    title: string
    slug: string
    readingMinutes: number
    status: PublishStatus
    position: number
    hasVideo: boolean
}

export interface OutlineSection {
    id: number
    title: string
    position: number
    lessons: OutlineLesson[]
}

export interface CourseDetail extends CourseSummary {
    description: string | null
    sections: OutlineSection[]
}

/** A lesson as the owner sees it. */
export interface LessonDetail {
    id: number
    courseId: number
    sectionId: number
    title: string
    slug: string
    content: string
    youtubeVideoId: string | null
    readingMinutes: number
    status: PublishStatus
    position: number
    publishedAt: string | null
    createdAt: string
    updatedAt: string
}

/** A published lesson as visitors see it. */
export type PublicLesson = Omit<
    LessonDetail,
    'courseId' | 'sectionId' | 'position' | 'status'
>
