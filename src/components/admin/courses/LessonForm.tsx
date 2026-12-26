'use client'

import { useQueryClient } from '@tanstack/react-query'
import { Card, Form, Grid, Input, type FormRule } from 'antd'
import { createLesson, getLesson, updateLesson } from '@/lib/admin/courses-api'
import type { LessonDetail } from '@/types/course'
import { MarkdownField } from '../blogs/MarkdownField'
import {
    FormAlerts,
    FormFields,
    MobileSaveBar,
    SaveButton,
    SlugField,
    StatusField,
    TitleField,
} from './content-form-fields'
import { draftKeys } from './draft-store'
import {
    isBlankLesson,
    toLessonCreateBody,
    toLessonFormValues,
    toLessonUpdateBody,
    type LessonFormValues,
} from './lesson-form-values'
import { useContentForm } from './use-content-form'

interface LessonFormProps {
    courseId: number
    sectionId: number
    lesson?: LessonDetail
}

/** A published lesson needs text or a video, as on the backend. */
const publishableRule: FormRule = ({ getFieldsValue }) => ({
    validator: async () => {
        const values = getFieldsValue(true) as LessonFormValues
        if (values.status !== 'published' || !isBlankLesson(values)) return
        throw new Error('Add some text or a video before publishing.')
    },
})

const LessonDetailsForm = ({
    courseId,
    sectionId,
    lesson,
    draftKey,
}: LessonFormProps & { draftKey: string }) => {
    const [form] = Form.useForm<LessonFormValues>()
    const queryClient = useQueryClient()
    const screens = Grid.useBreakpoint()
    /** An older response that is still on its way must not replace this one. */
    const cacheLesson = async (result: LessonDetail) => {
        await queryClient.cancelQueries({ queryKey: ['lesson', result.id] })
        queryClient.setQueryData(['lesson', result.id], result)
    }
    const content = useContentForm({
        form,
        draftKey,
        item: lesson,
        label: 'Lesson',
        toValues: toLessonFormValues,
        create: (values: LessonFormValues) =>
            createLesson(sectionId, toLessonCreateBody(values)),
        changes: toLessonUpdateBody,
        update: updateLesson,
        fetchLatest: async (id) => {
            const latest = await getLesson(id)
            await cacheLesson(latest)
            return latest
        },
        synced: (result: LessonDetail) => {
            const { title, slug, youtubeUrl } = toLessonFormValues(result)
            return { title, slug, youtubeUrl }
        },
        cache: async (result) => {
            await cacheLesson(result)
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
            initialValues={content.initialValues}
            onValuesChange={content.changed}
            onFinish={content.save}
            className="pb-20 md:pb-0"
        >
            <FormAlerts
                error={content.error}
                notice={content.notice}
                onLoadLatest={content.loadLatest}
            />
            <FormFields disabled={content.creating}>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="min-w-0">
                        <TitleField placeholder="Lesson title" />
                        <Form.Item
                            label="Content"
                            name="content"
                            dependencies={['status', 'youtubeUrl']}
                            rules={[publishableRule]}
                        >
                            <MarkdownField />
                        </Form.Item>
                    </div>
                    <Card size="small" className="h-fit lg:sticky lg:top-4">
                        <StatusField />
                        <SlugField
                            isNew={!content.saved}
                            locked={content.slugLocked}
                            saving={content.saving}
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
            </FormFields>
            {!screens.md && <MobileSaveBar>{saveButton}</MobileSaveBar>}
        </Form>
    )
}

/** Create (no `lesson`) or edit (with `lesson`) a lesson of a section. */
export const LessonForm = (props: LessonFormProps) => {
    const { lesson, sectionId } = props
    const draftKey = lesson ? draftKeys.lesson(lesson.id) : draftKeys.newLesson(sectionId)
    return <LessonDetailsForm key={draftKey} {...props} draftKey={draftKey} />
}
