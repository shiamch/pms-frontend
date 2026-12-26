'use client'

import { useQueryClient } from '@tanstack/react-query'
import { Card, Form, Grid, Input } from 'antd'
import { createLesson, updateLesson } from '@/lib/admin/courses-api'
import type { LessonDetail } from '@/types/course'
import { MarkdownField } from '../blogs/MarkdownField'
import {
    FormAlerts,
    MobileSaveBar,
    SaveButton,
    SlugField,
    StatusField,
    TitleField,
} from './content-form-fields'
import {
    toLessonCreateBody,
    toLessonFormValues,
    toLessonUpdateBody,
    type LessonFormValues,
} from './lesson-form-values'
import { useContentForm } from './use-content-form'

/** Create (no `lesson`) or edit (with `lesson`) a lesson of a section. */
export const LessonForm = ({
    courseId,
    sectionId,
    lesson,
}: {
    courseId: number
    sectionId: number
    lesson?: LessonDetail
}) => {
    const [form] = Form.useForm<LessonFormValues>()
    const queryClient = useQueryClient()
    const screens = Grid.useBreakpoint()
    const content = useContentForm({
        form,
        initial: lesson,
        label: 'Lesson',
        create: (values: LessonFormValues) =>
            createLesson(sectionId, toLessonCreateBody(values)),
        changes: toLessonUpdateBody,
        update: updateLesson,
        synced: (result: LessonDetail) => {
            const { title, slug, youtubeUrl } = toLessonFormValues(result)
            return { title, slug, youtubeUrl }
        },
        cache: (result) => {
            queryClient.setQueryData(['lesson', result.id], result)
            return Promise.all([
                queryClient.invalidateQueries({ queryKey: ['course', courseId] }),
                queryClient.invalidateQueries({ queryKey: ['courses'] }),
            ])
        },
        editHref: (result) => `/admin/courses/${courseId}/lessons/${result.id}/edit`,
    })

    const saveButton = (
        <SaveButton loading={content.saving}>
            {content.saved ? 'Save changes' : 'Save lesson'}
        </SaveButton>
    )

    return (
        <Form<LessonFormValues>
            form={form}
            layout="vertical"
            initialValues={toLessonFormValues(lesson)}
            onValuesChange={() => content.setDirty(true)}
            onFinish={content.save}
            className="pb-20 md:pb-0"
        >
            <FormAlerts error={content.error} notice={content.notice} />
            {/* Creating ends on another page, so nothing may be typed meanwhile. */}
            <fieldset
                disabled={!content.saved && content.saving}
                className="m-0 min-w-0 border-0 p-0"
            >
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="min-w-0">
                        <TitleField placeholder="Lesson title" />
                        <Form.Item label="Content" name="content">
                            <MarkdownField />
                        </Form.Item>
                    </div>
                    <Card size="small" className="h-fit lg:sticky lg:top-4">
                        <StatusField />
                        <SlugField
                            isNew={!content.saved}
                            locked={content.slugLocked}
                            onUnlock={content.unlockSlug}
                        />
                        <Form.Item
                            label="YouTube URL"
                            name="youtubeUrl"
                            extra="Optional. Shown above the text."
                        >
                            <Input placeholder="https://youtu.be/…" />
                        </Form.Item>
                        {screens.md && saveButton}
                    </Card>
                </div>
            </fieldset>
            {!screens.md && <MobileSaveBar>{saveButton}</MobileSaveBar>}
        </Form>
    )
}
