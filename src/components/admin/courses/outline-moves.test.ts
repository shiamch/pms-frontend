import { describe, expect, it } from 'vitest'
import type { OutlineLesson, OutlineSection } from '@/types/course'
import {
    moveLesson,
    moveLessonsToSection,
    moveLessonToSection,
    moveSection,
} from './outline-moves'

const lesson = (id: number): OutlineLesson => ({
    id,
    title: `Lesson ${id}`,
    slug: `lesson-${id}`,
    readingMinutes: 1,
    status: 'draft',
    position: id,
    hasVideo: false,
})

const section = (id: number, lessonIds: number[]): OutlineSection => ({
    id,
    title: `Section ${id}`,
    position: id,
    lessons: lessonIds.map(lesson),
})

const sections = [section(1, [11, 12, 13]), section(2, [21]), section(3, [])]

const shape = (list: OutlineSection[]) =>
    list.map(({ id, lessons }) => [id, lessons.map((item) => item.id)])

const original = shape(sections)

describe('moveSection', () => {
    it('swaps a section with its neighbour', () => {
        expect(shape(moveSection(sections, 2, 'up')).map(([id]) => id)).toEqual([2, 1, 3])
        expect(shape(moveSection(sections, 2, 'down')).map(([id]) => id)).toEqual([
            1, 3, 2,
        ])
        expect(shape(sections)).toEqual(original)
    })

    it.each([
        [1, 'up'],
        [3, 'down'],
    ] as const)('keeps the order when section %i moves %s', (id, direction) => {
        const moved = moveSection(sections, id, direction)

        expect(shape(moved)).toEqual(original)
        expect(moved).not.toBe(sections)
    })
})

describe('moveLesson', () => {
    it('swaps a lesson with its neighbour inside its section', () => {
        expect(shape(moveLesson(sections, 12, 'up'))[0]).toEqual([1, [12, 11, 13]])
        expect(shape(moveLesson(sections, 12, 'down'))[0]).toEqual([1, [11, 13, 12]])
        expect(shape(sections)).toEqual(original)
    })

    it.each([
        [11, 'up'],
        [13, 'down'],
        [21, 'up'],
        [21, 'down'],
    ] as const)('keeps the order when lesson %i moves %s', (id, direction) => {
        const moved = moveLesson(sections, id, direction)

        expect(shape(moved)).toEqual(original)
        expect(moved).not.toBe(sections)
    })
})

describe('moveLessonToSection', () => {
    it('puts the lesson last in the other section', () => {
        expect(shape(moveLessonToSection(sections, 11, 2))).toEqual([
            [1, [12, 13]],
            [2, [21, 11]],
            [3, []],
        ])
        expect(shape(sections)).toEqual(original)
    })

    it.each([
        [99, 2],
        [11, 99],
    ])('changes nothing for lesson %i and section %i', (lessonId, sectionId) => {
        expect(shape(moveLessonToSection(sections, lessonId, sectionId))).toEqual(
            original,
        )
    })
})

describe('moveLessonsToSection', () => {
    it('adds lessons at the end in outline order, whatever order they were picked in', () => {
        expect(shape(moveLessonsToSection(sections, [21, 13, 11], 3))).toEqual([
            [1, [12]],
            [2, []],
            [3, [11, 13, 21]],
        ])
        expect(shape(sections)).toEqual(original)
    })

    it('keeps every lesson when the section does not exist', () => {
        expect(shape(moveLessonsToSection(sections, [11, 21], 99))).toEqual(original)
    })
})
