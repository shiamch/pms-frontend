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

export type TrashType = 'course' | 'section' | 'lesson'

/** Points at one thing in the trash. */
export interface TrashRef {
    type: TrashType
    id: number
}

/** One thing that was moved to the trash, with whatever went along with it. */
export interface TrashItem extends TrashRef {
    title: string
    courseId: number
    courseTitle: string
    /** Restoring it makes something public at once. */
    willBePublic: boolean
    /** Items in it with a trash row of their own; deleting it forever takes them too. */
    separateItems: number
    deletedAt: string
}
