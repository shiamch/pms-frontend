'use client'

import { Button, Popconfirm, Select } from 'antd'
import type { OutlineSection } from '@/types/course'

/** Says how many lessons are selected. */
export const selectedText = (count: number) =>
    `${count} ${count === 1 ? 'lesson' : 'lessons'} selected`

/** Actions for the selected lessons. Renders nothing when none is selected. */
export const BulkBar = ({
    count,
    sections,
    busy,
    onPublish,
    onUnpublish,
    onMove,
    onTrash,
    onClear,
}: {
    count: number
    sections: OutlineSection[]
    busy: boolean
    onPublish: () => void
    onUnpublish: () => void
    onMove: (sectionId: number) => void
    onTrash: () => void
    onClear: () => void
}) => {
    if (count === 0) return null
    const lessons = count === 1 ? '1 lesson' : `${count} lessons`
    return (
        <div
            role="region"
            aria-label="Selected lessons"
            className="sticky top-2 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-zinc-300 bg-white p-3 shadow-sm"
        >
            <span className="mr-auto font-medium">{selectedText(count)}</span>
            <Button aria-label="Publish selected" disabled={busy} onClick={onPublish}>
                Publish
            </Button>
            <Button aria-label="Unpublish selected" disabled={busy} onClick={onUnpublish}>
                Unpublish
            </Button>
            {sections.length > 1 && (
                <Select<number>
                    aria-label="Move selected lessons to section"
                    placeholder="Move to section"
                    value={null}
                    disabled={busy}
                    className="w-40"
                    options={sections.map(({ id, title }) => ({
                        value: id,
                        label: title,
                    }))}
                    onChange={onMove}
                />
            )}
            <Popconfirm
                title={`Move ${lessons} to trash?`}
                description="You can restore them, with student progress, from the trash."
                okText="Move to trash"
                okButtonProps={{ danger: true }}
                onConfirm={onTrash}
            >
                <Button danger aria-label="Trash selected" disabled={busy}>
                    Trash
                </Button>
            </Popconfirm>
            <Button type="text" aria-label="Clear selection" onClick={onClear}>
                Clear
            </Button>
        </div>
    )
}
