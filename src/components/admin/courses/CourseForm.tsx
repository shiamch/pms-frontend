'use client'

import { DeleteOutlined, EditOutlined, SaveOutlined } from '@ant-design/icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Card, Form, Grid, Input, Popconfirm, Radio } from 'antd'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createCourse, deleteCourse, updateCourse } from '@/lib/admin/courses-api'
import { getErrorMessage, getFieldErrors } from '@/lib/admin/errors'
import { useUnsavedChanges } from '@/lib/admin/use-unsaved-changes'
import { SLUG_PATTERN } from '@/lib/slug'
import type { CourseDetail, CourseSummary } from '@/types/course'
import { MarkdownField } from '../blogs/MarkdownField'
import {
    toCourseCreateBody,
    toCourseFormValues,
    toCourseUpdateBody,
    type CourseFormValues,
} from './course-form-values'

const slugNotice = (typed: string, saved: string) =>
    typed && typed !== saved
        ? `Saved with slug “${saved}” because “${typed}” was taken.`
        : null

/** Delete button with a confirmation. Refreshes the course lists when done. */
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
    const mutation = useMutation({
        mutationFn: () => deleteCourse(course.id),
        onSuccess: async () => {
            message.success('Course deleted')
            queryClient.removeQueries({ queryKey: ['course', course.id] })
            await queryClient.invalidateQueries({ queryKey: ['courses'] })
            onDeleted?.()
        },
        onError: (err) => message.error(getErrorMessage(err)),
    })

    return (
        <Popconfirm
            title={`Delete “${course.title}”?`}
            description="This also deletes its lessons and student progress."
            okText="Delete"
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

/** Create (no `course`) or edit (with `course`) the details of a course. */
export const CourseForm = ({ course }: { course?: CourseDetail }) => {
    const [form] = Form.useForm<CourseFormValues>()
    const { message, modal } = App.useApp()
    const router = useRouter()
    const queryClient = useQueryClient()
    const screens = Grid.useBreakpoint()
    const [saved, setSaved] = useState<CourseDetail | undefined>(course)
    const [dirty, setDirty] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [notice, setNotice] = useState<string | null>(null)
    const [slugUnlocked, setSlugUnlocked] = useState(false)
    useUnsavedChanges(dirty)

    const slugLocked = saved?.status === 'published' && !slugUnlocked

    const mutation = useMutation({
        mutationFn: async (values: CourseFormValues) => {
            if (!saved) {
                const created = await createCourse(toCourseCreateBody(values))
                return { course: created, changed: true }
            }
            const body = toCourseUpdateBody(values, saved)
            if (Object.keys(body).length === 0) return { course: saved, changed: false }
            return { course: await updateCourse(saved.id, body), changed: true }
        },
        onMutate: () => {
            setError(null)
            setNotice(null)
        },
        onSuccess: async ({ course: result, changed }, values) => {
            const typedSlug = values.slug.trim().toLowerCase()
            const changedSlug = slugNotice(typedSlug, result.slug)
            // Edits typed while the save was running are still unsaved.
            const current = form.getFieldsValue(true) as CourseFormValues
            setDirty(Object.keys(toCourseUpdateBody(current, result)).length > 0)
            if (!changed) {
                message.info('No changes to save')
                return
            }
            queryClient.setQueryData(['course', result.id], result)
            await queryClient.invalidateQueries({ queryKey: ['courses'] })
            if (!saved) {
                message.success('Course created')
                if (changedSlug) message.warning(changedSlug, 6)
                // Next keeps this page's state, so "New course" would reopen filled in.
                form.resetFields()
                setDirty(false)
                router.replace(`/admin/courses/${result.id}/edit`)
                return
            }
            setSaved(result)
            setSlugUnlocked(false)
            form.setFieldsValue({ slug: result.slug })
            setNotice(changedSlug)
            message.success('Course saved')
        },
        onError: (err) => {
            const fieldErrors = getFieldErrors(err)
            if (fieldErrors.length === 0) {
                setError(getErrorMessage(err))
                return
            }
            form.setFields(
                fieldErrors.map(({ name, errors }) => ({
                    name: name as keyof CourseFormValues,
                    errors,
                })),
            )
            setError('Please fix the highlighted fields.')
        },
    })

    const unlockSlug = () =>
        modal.confirm({
            title: 'Change the slug?',
            content:
                'Changing the slug of a published course breaks its existing links and search results.',
            okText: 'Change slug',
            okButtonProps: { danger: true },
            onOk: () => setSlugUnlocked(true),
        })

    const saveButton = (
        <Button
            type="primary"
            htmlType="submit"
            icon={<SaveOutlined />}
            loading={mutation.isPending}
            block
        >
            {saved ? 'Save changes' : 'Save course'}
        </Button>
    )

    return (
        <Form<CourseFormValues>
            form={form}
            layout="vertical"
            initialValues={toCourseFormValues(course)}
            onValuesChange={() => setDirty(true)}
            onFinish={(values) => mutation.mutate(values)}
            // With an outline below, the outline leaves room for the fixed save bar.
            className={course ? undefined : 'pb-20 md:pb-0'}
        >
            {error && <Alert type="error" showIcon title={error} className="mb-4" />}
            {notice && (
                <Alert type="warning" showIcon title={notice} className="mb-4" closable />
            )}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="min-w-0">
                    <Form.Item
                        label="Title"
                        name="title"
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: 'Title is required',
                            },
                            { max: 200, message: 'Title must be at most 200 characters' },
                        ]}
                    >
                        <Input size="large" placeholder="Course title" />
                    </Form.Item>
                    <Form.Item label="Description" name="description">
                        <MarkdownField />
                    </Form.Item>
                </div>
                <Card size="small" className="h-fit lg:sticky lg:top-4">
                    <Form.Item label="Status" name="status">
                        <Radio.Group
                            optionType="button"
                            buttonStyle="solid"
                            options={[
                                { label: 'Draft', value: 'draft' },
                                { label: 'Published', value: 'published' },
                            ]}
                        />
                    </Form.Item>
                    <Form.Item
                        label="Slug"
                        name="slug"
                        extra={
                            saved ? undefined : 'Leave empty to build it from the title.'
                        }
                        rules={[
                            {
                                pattern: SLUG_PATTERN,
                                message: 'Use letters, numbers and single dashes only',
                            },
                            { max: 200, message: 'Slug must be at most 200 characters' },
                        ]}
                    >
                        <Input
                            disabled={slugLocked}
                            suffix={
                                // Always an element: adding a suffix later remounts the input.
                                <span>
                                    {slugLocked && (
                                        <Button
                                            type="link"
                                            size="small"
                                            icon={<EditOutlined />}
                                            onClick={unlockSlug}
                                        >
                                            Edit slug
                                        </Button>
                                    )}
                                </span>
                            }
                        />
                    </Form.Item>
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
                                onDeleted={() => {
                                    setDirty(false)
                                    router.replace('/admin/courses')
                                }}
                            />
                        </div>
                    )}
                </Card>
            </div>
            {!screens.md && (
                <div className="fixed inset-x-0 bottom-0 z-10 border-t border-neutral-200 bg-white p-3">
                    {saveButton}
                </div>
            )}
        </Form>
    )
}
