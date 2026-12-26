'use client'

import {
    ArrowDownOutlined,
    ArrowUpOutlined,
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
} from '@ant-design/icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, Input, Popconfirm, Select, Space } from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import { useState } from 'react'
import {
    addSection,
    deleteLesson,
    deleteSection,
    renameSection,
    saveOutline,
} from '@/lib/admin/courses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import type { CourseDetail, OutlineLesson, OutlineSection } from '@/types/course'
import { StatusTag } from '../blogs/StatusTag'
import { guardLeave } from './guard-leave'
import {
    moveLesson,
    moveLessonToSection,
    moveSection,
    type MoveDirection,
} from './outline-moves'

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
    reorder: (next: OutlineSection[]) => void
}

const outlineError = (err: unknown) =>
    isAxiosError(err) && err.response?.status === 409
        ? 'The outline changed. Reload and try again.'
        : getErrorMessage(err)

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
        title={`Delete “${title}”?`}
        description={warning}
        okText="Delete"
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
}: OutlineControls & {
    lesson: OutlineLesson
    index: number
    section: OutlineSection
}) => {
    const others = sections.filter((item) => item.id !== section.id)
    return (
        <li className="flex flex-col gap-2 border-b border-zinc-100 py-2 last:border-0 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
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
                    warning="Student progress on it is deleted too."
                    busy={busy}
                    onConfirm={() => run(() => deleteLesson(lesson.id))}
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
    const { courseId, sections, busy, run, reorder } = controls
    return (
        <Card size="small">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <SectionTitle section={section} busy={busy} run={run} />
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
                        warning="This also deletes its lessons and student progress."
                        busy={busy}
                        onConfirm={() => run(() => deleteSection(section.id))}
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
        className="mb-3"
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
    const courseKey = ['course', course.id]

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
        reorder: (next) => mutation.mutate(() => saveOutline(course.id, next)),
    }

    return (
        <section aria-labelledby="outline-heading" className="mt-8 pb-20 md:pb-0">
            <h2 id="outline-heading" className="mt-0 mb-3 text-lg font-semibold">
                Outline
            </h2>
            {error && <Alert type="error" showIcon title={error} className="mb-3" />}
            {outOfDate && !mutation.isPending && (
                <StaleAlert saved={mutation.isSuccess} onReload={onReload} />
            )}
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
