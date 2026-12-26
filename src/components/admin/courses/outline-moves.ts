import type { OutlineSection } from '@/types/course'

export type MoveDirection = 'up' | 'down'

/** Swaps an item with its neighbour. Unchanged order if there is none. */
const swapWithNeighbour = <T extends { id: number }>(
    items: T[],
    id: number,
    direction: MoveDirection,
): T[] => {
    const next = [...items]
    const from = items.findIndex((item) => item.id === id)
    const to = direction === 'up' ? from - 1 : from + 1
    if (from < 0 || to < 0 || to >= items.length) return next

    ;[next[from], next[to]] = [next[to], next[from]]
    return next
}

/** Moves a section one place up or down. */
export const moveSection = (
    sections: OutlineSection[],
    sectionId: number,
    direction: MoveDirection,
) => swapWithNeighbour(sections, sectionId, direction)

/** Moves a lesson one place up or down inside its section. */
export const moveLesson = (
    sections: OutlineSection[],
    lessonId: number,
    direction: MoveDirection,
): OutlineSection[] =>
    sections.map((section) => ({
        ...section,
        lessons: swapWithNeighbour(section.lessons, lessonId, direction),
    }))

/** Moves a lesson to the end of a section. */
export const moveLessonToSection = (
    sections: OutlineSection[],
    lessonId: number,
    sectionId: number,
): OutlineSection[] => {
    const moved = sections
        .flatMap((section) => section.lessons)
        .find((lesson) => lesson.id === lessonId)
    if (!moved || !sections.some((section) => section.id === sectionId)) {
        return [...sections]
    }

    return sections.map((section) => {
        const others = section.lessons.filter((lesson) => lesson.id !== lessonId)
        return {
            ...section,
            lessons: section.id === sectionId ? [...others, moved] : others,
        }
    })
}
