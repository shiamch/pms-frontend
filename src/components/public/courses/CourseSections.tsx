import { bnNumber } from '@/lib/bangla'
import { flattenLessons, type CourseLinks } from '@/lib/course-nav'
import type { CourseDetail, OutlineLesson } from '@/types/course'
import { LessonRow } from './LessonRow'

const lengthOf = ({ hasVideo, readingMinutes }: OutlineLesson) =>
    `${hasVideo ? 'video · ' : ''}${bnNumber(readingMinutes)} মি.`

/** Every lesson of a course, numbered, in a card per section. */
export const CourseSections = ({
    course,
    links,
    showProgress,
}: {
    course: CourseDetail
    links: CourseLinks
    showProgress: boolean
}) => {
    const order = flattenLessons(course).map(({ id }) => id)
    return (
        <div className="space-y-4.5">
            {course.sections.map((section) => (
                <section
                    key={section.id}
                    className="overflow-hidden rounded-[14px] border border-line"
                >
                    <h3 className="bg-[#f6f8fb] px-5 py-3.5 text-lg font-semibold break-words">
                        {section.title}
                    </h3>
                    <ol>
                        {section.lessons.map((lesson) => (
                            <li key={lesson.id} className="border-t border-line px-5">
                                <LessonRow
                                    href={links.lesson(lesson)}
                                    lesson={lesson}
                                    number={order.indexOf(lesson.id) + 1}
                                    progressOf={showProgress ? course.slug : undefined}
                                    note={lengthOf(lesson)}
                                />
                            </li>
                        ))}
                    </ol>
                </section>
            ))}
        </div>
    )
}
