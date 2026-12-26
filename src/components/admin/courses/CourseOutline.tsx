'use client'

import {
    ArrowDownOutlined,
    ArrowUpOutlined,
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
} from '@ant-design/icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
    Alert,
    App,
    Button,
    Card,
    Checkbox,
    Input,
    Popconfirm,
    Select,
    Space,
} from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import { useRef, useState } from 'react'
import {
    addSection,
    bulkLessons,
    deleteLesson,
    deleteSection,
    renameSection,
    saveOutline,
    type BulkAction,
} from '@/lib/admin/courses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import { flattenLessons } from '@/lib/course-nav'
import type { CourseDetail, OutlineLesson, OutlineSection } from '@/types/course'
import { StatusTag } from '../blogs/StatusTag'
import { BulkBar, selectedText } from './BulkBar'
import { draftKeys, readDraft } from './draft-store'
import { guardLeave } from './guard-leave'
import {
    moveLesson,
    moveLessonsToSection,
    moveLessonToSection,
    moveSection,
    type MoveDirection,
} from './outline-moves'
import { useTrashedMessage } from './use-trashed-message'

/** Runs one change to the outline. `onDone` is called only if it succeeds. */
type Run = (action: () => Promise<unknown>, onDone?: () => void) => void

/** A change on its way. A saved order returns the course; other changes return null. */
type Change = () => Promise<CourseDetail | null>

interface OutlineControls {
    courseId: number
    sections: OutlineSection[]
    busy: boolean
    run: Run
    /** Saves a new order of sections and lessons. */
    reorder: (next: OutlineSection[], onDone?: () => void) => void
    /** Publishes, unpublishes or trashes lessons, all or none. */
    bulk: (action: BulkAction, lessonIds: number[], onDone?: () => void) => void
    /** Ids of the selected lessons. */
    selected: number[]
    select: (lessonIds: number[], on: boolean) => void
}

const outlineError = (err: unknown) =>
    isAxiosError(err) && err.response?.status === 409
        ? 'The outline changed. Reload and try again.'
        : getErrorMessage(err)

/** Names the lessons with unsaved text, which could not be saved after a status change. */
const unsavedProblem = (lessons: OutlineLesson[]) => {
    const names = lessons
        .filter(({ id }) => readDraft(draftKeys.lesson(id)))
        .map(({ title }) => `“${title}”`)
    return names.length > 0
        ? `Open and save or discard your unsaved text first: ${names.join(', ')}.`
        : null
}

const MoveButtons = ({
    label,
    index,
    count,
    busy,
    onMove,
}: {
    label: string
    index: number
    count: number
    busy: boolean
    onMove: (direction: MoveDirection) => void
}) => (
    <>
        <Button
            icon={<ArrowUpOutlined />}
            aria-label={`Move ${label} up`}
            disabled={busy || index === 0}
            onClick={() => onMove('up')}
        />
        <Button
            icon={<ArrowDownOutlined />}
            aria-label={`Move ${label} down`}
            disabled={busy || index === count - 1}
            onClick={() => onMove('down')}
        />
    </>
)

const DeleteButton = ({
    label,
    title,
    warning,
    busy,
    onConfirm,
}: {
    label: string
    title: string
    warning: string
    busy: boolean
    onConfirm: () => void
}) => (
    <Popconfirm
        title={`Move “${title}” to trash?`}
        description={warning}
        okText="Move to trash"
        okButtonProps={{ danger: true }}
        onConfirm={onConfirm}
    >
        <Button danger icon={<DeleteOutlined />} aria-label={label} disabled={busy} />
    </Popconfirm>
)

const LessonRow = ({
    lesson,
    index,
    section,
    courseId,
    sections,
    busy,
    run,
    reorder,
    bulk,
    selected,
    select,
}: OutlineControls & {
    lesson: OutlineLesson
    index: number
    section: OutlineSection
}) => {
    const others = sections.filter((item) => item.id !== section.id)
    const showTrashed = useTrashedMessage()
    const published = lesson.status === 'published'
    return (
        <li className="flex flex-col gap-2 border-b border-zinc-100 py-2 last:border-0 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <Checkbox
                    aria-label={`Select lesson ${lesson.title}`}
                    checked={selected.includes(lesson.id)}
                    onChange={(event) => select([lesson.id], event.target.checked)}
                />
                <Link
                    href={`/admin/courses/${courseId}/lessons/${lesson.id}/edit`}
                    onClick={guardLeave}
                    className="min-w-0 break-words"
                >
                    {lesson.title}
                </Link>
                <StatusTag status={lesson.status} />
            </div>
            <Space wrap>
                <Button
                    aria-label={`${published ? 'Unpublish' : 'Publish'} lesson ${lesson.title}`}
                    disabled={busy}
                    onClick={() => bulk(published ? 'unpublish' : 'publish', [lesson.id])}
                >
                    {published ? 'Unpublish' : 'Publish'}
                </Button>
                {others.length > 0 && (
                    <Select<number>
                        aria-label={`Move lesson ${lesson.title} to section`}
                        placeholder="Move to section"
                        value={null}
                        disabled={busy}
                        className="w-44"
                        options={others.map(({ id, title }) => ({
                            value: id,
                            label: title,
                        }))}
                        onChange={(target) =>
                            reorder(moveLessonToSection(sections, lesson.id, target))
                        }
                    />
                )}
                <MoveButtons
                    label={`lesson ${lesson.title}`}
                    index={index}
                    count={section.lessons.length}
                    busy={busy}
                    onMove={(direction) =>
                        reorder(moveLesson(sections, lesson.id, direction))
                    }
                />
                <DeleteButton
                    label={`Delete lesson ${lesson.title}`}
                    title={lesson.title}
                    warning="You can restore it, with student progress."
                    busy={busy}
                    onConfirm={() =>
                        run(
                            () => deleteLesson(lesson.id),
                            () =>
                                showTrashed('Lesson moved to trash', [
                                    { type: 'lesson', id: lesson.id },
                                ]),
                        )
                    }
                />
            </Space>
        </li>
    )
}

const SectionTitle = ({
    section,
    busy,
    run,
}: {
    section: OutlineSection
    busy: boolean
    run: Run
}) => {
    const [draft, setDraft] = useState<string | null>(null)

    if (draft === null) {
        return (
            <div className="flex min-w-0 flex-1 items-center gap-1">
                <h3 className="m-0 min-w-0 text-base font-semibold break-words">
                    {section.title}
                </h3>
                <Button
                    type="text"
                    icon={<EditOutlined />}
                    aria-label={`Rename section ${section.title}`}
                    disabled={busy}
                    onClick={() => setDraft(section.title)}
                />
            </div>
        )
    }

    const save = () => {
        const title = draft.trim()
        if (!title || busy) return
        run(
            () => renameSection(section.id, title),
            () => setDraft(null),
        )
    }

    return (
        <Space.Compact className="min-w-0 flex-1">
            <Input
                autoFocus
                aria-label="Section title"
                maxLength={200}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onPressEnter={save}
            />
            <Button type="primary" disabled={busy || !draft.trim()} onClick={save}>
                Save
            </Button>
            <Button onClick={() => setDraft(null)}>Cancel</Button>
        </Space.Compact>
    )
}

const SectionCard = ({
    section,
    index,
    ...controls
}: OutlineControls & { section: OutlineSection; index: number }) => {
    const { courseId, sections, busy, run, reorder, selected, select } = controls
    const showTrashed = useTrashedMessage()
    const ids = section.lessons.map((lesson) => lesson.id)
    const chosen = ids.filter((id) => selected.includes(id)).length
    return (
        <Card size="small">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Checkbox
                        aria-label={`Select all lessons in ${section.title}`}
                        disabled={ids.length === 0}
                        checked={ids.length > 0 && chosen === ids.length}
                        indeterminate={chosen > 0 && chosen < ids.length}
                        onChange={(event) => select(ids, event.target.checked)}
                    />
                    <SectionTitle section={section} busy={busy} run={run} />
                </div>
                <Space>
                    <MoveButtons
                        label={`section ${section.title}`}
                        index={index}
                        count={sections.length}
                        busy={busy}
                        onMove={(direction) =>
                            reorder(moveSection(sections, section.id, direction))
                        }
                    />
                    <DeleteButton
                        label={`Delete section ${section.title}`}
                        title={section.title}
                        warning="Its lessons go too. You can restore it, with student progress."
                        busy={busy}
                        onConfirm={() =>
                            run(
                                () => deleteSection(section.id),
                                () =>
                                    showTrashed('Section moved to trash', [
                                        { type: 'section', id: section.id },
                                    ]),
                            )
                        }
                    />
                </Space>
            </div>
            <ul className="m-0 mt-2 list-none p-0">
                {section.lessons.map((lesson, lessonIndex) => (
                    <LessonRow
                        key={lesson.id}
                        lesson={lesson}
                        index={lessonIndex}
                        section={section}
                        {...controls}
                    />
                ))}
            </ul>
            <Link
                href={`/admin/courses/${courseId}/lessons/new?section=${section.id}`}
                onClick={guardLeave}
                aria-label={`Add lesson to ${section.title}`}
                className="mt-2 inline-block"
            >
                <Button icon={<PlusOutlined />} tabIndex={-1}>
                    Add lesson
                </Button>
            </Link>
        </Card>
    )
}

const AddSection = ({
    courseId,
    busy,
    run,
}: Pick<OutlineControls, 'courseId' | 'busy' | 'run'>) => {
    const [title, setTitle] = useState('')

    const add = () => {
        const next = title.trim()
        if (!next || busy) return
        run(
            () => addSection(courseId, next),
            () => setTitle(''),
        )
    }

    return (
        <Space.Compact className="w-full max-w-md">
            <Input
                aria-label="New section title"
                placeholder="Section title"
                maxLength={200}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                onPressEnter={add}
            />
            <Button
                icon={<PlusOutlined />}
                disabled={busy || !title.trim()}
                onClick={add}
            >
                Add section
            </Button>
        </Space.Compact>
    )
}

const StaleAlert = ({ saved, onReload }: { saved: boolean; onReload: () => void }) => (
    <Alert
        type="warning"
        showIcon
        title={
            saved
                ? 'Saved, but the outline could not be reloaded.'
                : 'The outline could not be reloaded and may be out of date.'
        }
        // Reloads here, not the whole page, so unsaved course details stay.
        action={<Button onClick={onReload}>Reload outline</Button>}
        className="!mb-3"
    />
)

/**
 * Sections and lessons of a saved course. Every change is saved at once.
 * While `outOfDate`, changes are disabled until `onReload` succeeds.
 */
export const CourseOutline = ({
    course,
    outOfDate,
    onReload,
}: {
    course: CourseDetail
    outOfDate: boolean
    onReload: () => void
}) => {
    const queryClient = useQueryClient()
    const [error, setError] = useState<string | null>(null)
    const [picked, setPicked] = useState<number[]>([])
    const showTrashed = useTrashedMessage()
    const { message } = App.useApp()
    const headingRef = useRef<HTMLHeadingElement>(null)
    const courseKey = ['course', course.id]
    const lessons = flattenLessons(course)
    // Only lessons that are still here, in outline order.
    const selected = lessons.map(({ id }) => id).filter((id) => picked.includes(id))
    const clear = () => setPicked([])
    const hiddenUntilPublished =
        course.status === 'draft' && lessons.some(({ status }) => status === 'published')

    /** An older response that is still on its way must not put the old order back. */
    const cacheSaved = async (saved: CourseDetail) => {
        await queryClient.cancelQueries({ queryKey: courseKey })
        queryClient.setQueryData(courseKey, saved)
    }

    const mutation = useMutation({
        mutationFn: (change: Change) => change(),
        onMutate: () => setError(null),
        onError: (err) => setError(outlineError(err)),
        // A saved order is the server's answer. Otherwise, success or not, ask the
        // server. Controls stay disabled until then.
        onSettled: (saved) =>
            Promise.all([
                saved
                    ? cacheSaved(saved)
                    : queryClient.invalidateQueries({ queryKey: courseKey }),
                queryClient.invalidateQueries({ queryKey: ['courses'] }),
                queryClient.invalidateQueries({ queryKey: ['trash'] }),
            ]),
    })

    const controls: OutlineControls = {
        courseId: course.id,
        sections: course.sections,
        busy: mutation.isPending || outOfDate,
        run: (action, onDone) =>
            mutation.mutate(
                async () => {
                    await action()
                    return null
                },
                { onSuccess: onDone },
            ),
        reorder: (next, onDone) =>
            mutation.mutate(() => saveOutline(course.id, next), { onSuccess: onDone }),
        bulk: (action, lessonIds, onDone) => {
            const problem =
                action === 'trash'
                    ? null
                    : unsavedProblem(lessons.filter(({ id }) => lessonIds.includes(id)))
            if (problem) {
                setError(problem)
                return
            }
            mutation.mutate(
                async () => {
                    const saved = await bulkLessons(course.id, action, lessonIds)
                    // Edits based on the cached version would be refused.
                    for (const id of lessonIds)
                        queryClient.removeQueries({ queryKey: ['lesson', id] })
                    return saved
                },
                { onSuccess: onDone },
            )
        },
        selected,
        select: (ids, on) =>
            setPicked((current) => [
                ...current.filter((id) => !ids.includes(id)),
                ...(on ? ids : []),
            ]),
    }

    /** After a bulk change: the bar goes away, so the focus needs another place. */
    const finish = (ids: number[], text?: string) => {
        controls.select(ids, false)
        headingRef.current?.focus({ preventScroll: true })
        if (text) message.success(text)
    }

    const trashSelected = () =>
        controls.bulk('trash', selected, () => {
            finish(selected)
            showTrashed(
                'Lessons moved to trash',
                selected.map((id) => ({ type: 'lesson', id })),
            )
        })

    return (
        <section aria-labelledby="outline-heading" className="mt-8 pb-20 md:pb-0">
            <h2
                id="outline-heading"
                ref={headingRef}
                tabIndex={-1}
                className="mt-0 mb-3 text-lg font-semibold outline-none"
            >
                Outline
            </h2>
            <p role="status" className="sr-only">
                {selected.length > 0 && selectedText(selected.length)}
            </p>
            {error && <Alert type="error" showIcon title={error} className="!mb-3" />}
            {outOfDate && !mutation.isPending && (
                <StaleAlert saved={mutation.isSuccess} onReload={onReload} />
            )}
            {hiddenUntilPublished && (
                <Alert
                    type="info"
                    showIcon
                    title="This course is a draft. Visitors see its published lessons only once the course is published."
                    className="!mb-3"
                />
            )}
            <BulkBar
                count={selected.length}
                sections={course.sections}
                busy={controls.busy}
                onPublish={() =>
                    controls.bulk('publish', selected, () =>
                        finish(selected, 'Lessons published'),
                    )
                }
                onUnpublish={() =>
                    controls.bulk('unpublish', selected, () =>
                        finish(selected, 'Lessons unpublished'),
                    )
                }
                onMove={(sectionId) =>
                    controls.reorder(
                        moveLessonsToSection(course.sections, selected, sectionId),
                        () => finish(selected, 'Lessons moved'),
                    )
                }
                onTrash={trashSelected}
                onClear={clear}
            />
            <div className="flex flex-col gap-3">
                {course.sections.map((section, index) => (
                    <SectionCard
                        key={section.id}
                        section={section}
                        index={index}
                        {...controls}
                    />
                ))}
                <AddSection {...controls} />
            </div>
        </section>
    )
}
