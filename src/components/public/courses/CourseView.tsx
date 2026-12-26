import Link from 'next/link'
import { flattenLessons, type CourseLinks } from '@/lib/course-nav'
import { courseStats } from '@/lib/course-stats'
import { Markdown } from '@/lib/markdown/Markdown'
import type { CourseDetail } from '@/types/course'
import { Container, PageHeader } from '../Container'
import { Icon } from '../Icon'
import { backLink } from '../styles'
import { CourseCover } from './CourseCover'
import { CourseProgress } from './CourseProgress'
import { CourseSections } from './CourseSections'
import { StartButton } from './StartButton'

interface CourseViewProps {
    course: CourseDetail
    links: CourseLinks
    showProgress: boolean
}

const headingClass = 'mb-4 text-[1.75rem] leading-snug font-bold'

const Header = ({ course, links, showProgress }: CourseViewProps) => {
    const lessons = flattenLessons(course)
    // Counted here, because the preview decides which lessons are in the course.
    const stats = courseStats({
        lessonCount: lessons.length,
        totalMinutes: lessons.reduce(
            (sum, { readingMinutes }) => sum + readingMinutes,
            0,
        ),
    })
    return (
        <PageHeader className="flex flex-col-reverse gap-7 py-8 lg:flex-row lg:items-center lg:gap-16 lg:py-12">
            <div className="min-w-0 flex-[3]">
                <Link href="/courses" className={backLink}>
                    <Icon name="back" className="size-4.5" />
                    সব course
                </Link>
                <h1 className="mt-1 text-4xl leading-tight font-bold break-words lg:text-[3.25rem] lg:leading-tight">
                    {course.title}
                </h1>
                {course.excerpt && (
                    <p className="mt-2.5 max-w-[32em] text-xl break-words text-soft">
                        {course.excerpt}
                    </p>
                )}
                <p className="mt-3 font-medium">{stats}</p>
                {showProgress && (
                    <CourseProgress
                        courseSlug={course.slug}
                        lessonIds={lessons.map(({ id }) => id)}
                        className="mt-5 max-w-[440px]"
                    />
                )}
                {lessons.length > 0 && (
                    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                        <StartButton
                            courseSlug={course.slug}
                            lessons={lessons.map((lesson) => ({
                                id: lesson.id,
                                title: lesson.title,
                                href: links.lesson(lesson),
                            }))}
                            showProgress={showProgress}
                        />
                        <p className="text-base text-soft">ফ্রি, account লাগে না</p>
                    </div>
                )}
            </div>
            <CourseCover
                title={course.title}
                coverImageUrl={course.coverImageUrl}
                className="aspect-video w-full flex-[2] rounded-[14px]"
            />
        </PageHeader>
    )
}

/**
 * One course: what it is, its lessons and a way into them. Shared by the public
 * page and the admin preview.
 */
export const CourseView = (props: CourseViewProps) => {
    const { course } = props
    const description = course.description?.trim()
    return (
        <article>
            <Header {...props} />
            <Container
                className={`grid gap-x-16 gap-y-10 py-10 lg:py-14 ${description ? 'lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]' : ''}`}
            >
                <div className="min-w-0">
                    <h2 className={headingClass}>Lesson</h2>
                    {course.sections.length > 0 ? (
                        <CourseSections {...props} />
                    ) : (
                        <p>Lesson শিগগির আসছে।</p>
                    )}
                </div>
                {description && (
                    <div className="min-w-0">
                        <h2 className={headingClass}>এই course নিয়ে</h2>
                        <Markdown content={description} />
                    </div>
                )}
            </Container>
        </article>
    )
}
