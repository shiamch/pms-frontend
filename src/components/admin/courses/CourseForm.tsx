'use client'

import { DeleteOutlined } from '@ant-design/icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { App, Button, Card, Form, Grid, Input, Popconfirm } from 'antd'
import { useRouter } from 'next/navigation'
import {
    createCourse,
    deleteCourse,
    getCourse,
    updateCourse,
} from '@/lib/admin/courses-api'
import { getErrorMessage } from '@/lib/admin/errors'
import type { CourseDetail, CourseSummary } from '@/types/course'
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
import {
    toCourseCreateBody,
    toCourseFormValues,
    toCourseUpdateBody,
    type CourseFormValues,
} from './course-form-values'
import { draftKeys } from './draft-store'
import { useContentForm } from './use-content-form'
import { useTrashedMessage } from './use-trashed-message'

/**
 * Moves a course to the trash after a confirmation, and offers to undo it.
 * Refreshes the course lists when done.
 */
export const DeleteCourseButton = ({
    course,
    onDeleted,
    block,
}: {
    course: CourseSummary
    onDeleted?: () => void
    block?: boolean
}) => {
    const { message } = App.useApp()
    const queryClient = useQueryClient()
    const showTrashed = useTrashedMessage()
    const mutation = useMutation({
        mutationFn: () => deleteCourse(course.id),
        onSuccess: async () => {
            showTrashed('Course moved to trash', [{ type: 'course', id: course.id }])
            queryClient.removeQueries({ queryKey: ['course', course.id] })
            await queryClient.invalidateQueries({ queryKey: ['courses'] })
            void queryClient.invalidateQueries({ queryKey: ['trash'] })
            onDeleted?.()
        },
        onError: (err) => message.error(getErrorMessage(err)),
    })

    return (
        <Popconfirm
            title={`Move “${course.title}” to trash?`}
            description="Its lessons go too. You can restore it, with student progress."
            okText="Move to trash"
            okButtonProps={{ danger: true, loading: mutation.isPending }}
            onConfirm={() => mutation.mutateAsync()}
        >
            <Button
                danger
                icon={<DeleteOutlined />}
                block={block}
                aria-label={`Delete ${course.title}`}
            >
                Delete
            </Button>
        </Popconfirm>
    )
}

const CourseDetailsForm = ({
    course,
    draftKey,
}: {
    course?: CourseDetail
    draftKey: string
}) => {
    const [form] = Form.useForm<CourseFormValues>()
    const router = useRouter()
    const queryClient = useQueryClient()
    const screens = Grid.useBreakpoint()
    /** Keeps the cached outline: this one may be older than its last change. */
    const cacheDetails = (result: CourseDetail) =>
        queryClient.setQueryData<CourseDetail>(['course', result.id], (cached) => ({
            ...result,
            sections: cached?.sections ?? result.sections,
        }))
    const content = useContentForm({
        form,
        draftKey,
        item: course,
        label: 'Course',
        toValues: toCourseFormValues,
        create: (values: CourseFormValues) => createCourse(toCourseCreateBody(values)),
        changes: toCourseUpdateBody,
        update: updateCourse,
        fetchLatest: async (id) => {
            const latest = await getCourse(id)
            cacheDetails(latest)
            // The outline may have changed elsewhere too.
            void queryClient.invalidateQueries({ queryKey: ['course', id] })
            return latest
        },
        synced: (result: CourseDetail) => ({ slug: result.slug }),
        cache: (result) => {
            cacheDetails(result)
            return queryClient.invalidateQueries({ queryKey: ['courses'] })
        },
        editHref: (result) => `/admin/courses/${result.id}/edit`,
    })
    const { saved } = content

    const saveButton = (
        <SaveButton loading={content.saving}>
            {saved ? 'Save changes' : 'Save course'}
        </SaveButton>
    )

    return (
        <Form<CourseFormValues>
            form={form}
            layout="vertical"
            initialValues={content.initialValues}
            onValuesChange={content.changed}
            onFinish={content.save}
            // With an outline below, the outline leaves room for the fixed save bar.
            className={course ? undefined : 'pb-20 md:pb-0'}
        >
            <FormAlerts
                error={content.error}
                notice={content.notice}
                onLoadLatest={content.loadLatest}
            />
            <FormFields disabled={content.creating}>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="min-w-0">
                        <TitleField placeholder="Course title" />
                        <Form.Item label="Description" name="description">
                            <MarkdownField />
                        </Form.Item>
                    </div>
                    <Card size="small" className="h-fit lg:sticky lg:top-4">
                        <StatusField />
                        <SlugField
                            isNew={!saved}
                            locked={content.slugLocked}
                            saving={content.saving}
                            onUnlock={content.unlockSlug}
                        />
                        <Form.Item
                            label="Excerpt"
                            name="excerpt"
                            extra="Shown in lists and link previews."
                            rules={[
                                {
                                    max: 500,
                                    message: 'Excerpt must be at most 500 characters',
                                },
                            ]}
                        >
                            <Input.TextArea
                                autoSize={{ minRows: 3, maxRows: 6 }}
                                showCount
                                maxLength={500}
                            />
                        </Form.Item>
                        <Form.Item label="Cover image URL" name="coverImageUrl">
                            <Input placeholder="https://" />
                        </Form.Item>
                        {screens.md && saveButton}
                        {saved && (
                            <div className="mt-2">
                                <DeleteCourseButton
                                    course={saved}
                                    block
                                    // Unsaved text stays, in case the course is restored.
                                    onDeleted={() => router.replace('/admin/courses')}
                                />
                            </div>
                        )}
                    </Card>
                </div>
            </FormFields>
            {!screens.md && <MobileSaveBar>{saveButton}</MobileSaveBar>}
        </Form>
    )
}

/** Create (no `course`) or edit (with `course`) the details of a course. */
export const CourseForm = ({ course }: { course?: CourseDetail }) => {
    const draftKey = course ? draftKeys.course(course.id) : draftKeys.newCourse
    return <CourseDetailsForm key={draftKey} course={course} draftKey={draftKey} />
}
