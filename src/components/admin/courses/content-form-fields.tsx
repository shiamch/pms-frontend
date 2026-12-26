'use client'

import { EditOutlined, SaveOutlined } from '@ant-design/icons'
import { Alert, Button, Form, Input, Radio } from 'antd'
import type { ReactNode } from 'react'
import { SLUG_PATTERN } from '@/lib/slug'

/**
 * The error of a failed save and the notice about a changed slug. With
 * `onLoadLatest`, the error offers to load the version saved elsewhere.
 */
export const FormAlerts = ({
    error,
    notice,
    onLoadLatest,
}: {
    error: string | null
    notice: string | null
    onLoadLatest?: () => void
}) => (
    <>
        {error && (
            <Alert
                type="error"
                showIcon
                title={error}
                action={
                    onLoadLatest && (
                        <Button onClick={onLoadLatest}>Load latest version</Button>
                    )
                }
                className="mb-4"
            />
        )}
        {notice && (
            <Alert type="warning" showIcon title={notice} className="mb-4" closable />
        )}
    </>
)

/** Groups the fields of a form; while `disabled`, none of them can be edited. */
export const FormFields = ({
    disabled,
    children,
}: {
    disabled: boolean
    children: ReactNode
}) => (
    <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0">
        {children}
    </fieldset>
)

/** Required title of at most 200 characters. */
export const TitleField = ({ placeholder }: { placeholder: string }) => (
    <Form.Item
        label="Title"
        name="title"
        rules={[
            { required: true, whitespace: true, message: 'Title is required' },
            { max: 200, message: 'Title must be at most 200 characters' },
        ]}
    >
        <Input size="large" placeholder={placeholder} />
    </Form.Item>
)

/** Draft or published. */
export const StatusField = () => (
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
)

/**
 * Slug input. While `locked`, it is disabled and offers to unlock. While `saving`,
 * it is disabled too: a save that publishes locks the slug.
 */
export const SlugField = ({
    isNew,
    locked,
    saving,
    onUnlock,
}: {
    isNew: boolean
    locked: boolean
    saving: boolean
    onUnlock: () => void
}) => (
    <Form.Item
        label="Slug"
        name="slug"
        extra={isNew ? 'Leave empty to build it from the title.' : undefined}
        rules={[
            {
                pattern: SLUG_PATTERN,
                message: 'Use letters, numbers and single dashes only',
            },
            { max: 200, message: 'Slug must be at most 200 characters' },
        ]}
    >
        <Input
            disabled={locked || saving}
            suffix={
                // Always an element: adding a suffix later remounts the input.
                <span>
                    {locked && (
                        <Button
                            type="link"
                            size="small"
                            icon={<EditOutlined />}
                            disabled={saving}
                            onClick={onUnlock}
                        >
                            Edit slug
                        </Button>
                    )}
                </span>
            }
        />
    </Form.Item>
)

/** Submit button of the form. */
export const SaveButton = ({
    loading,
    children,
}: {
    loading: boolean
    children: ReactNode
}) => (
    <Button
        type="primary"
        htmlType="submit"
        icon={<SaveOutlined />}
        loading={loading}
        block
    >
        {children}
    </Button>
)

/** Keeps the save button at the bottom of a phone screen. */
export const MobileSaveBar = ({ children }: { children: ReactNode }) => (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-neutral-200 bg-white p-3">
        {children}
    </div>
)
