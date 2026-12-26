'use client'

import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { AuthRequestError } from '@/lib/student/auth-api'
import { useStillHere } from '../use-still-here'
import {
    authMessage,
    cleanCode,
    FIELD_MESSAGES,
    wrongFields,
    type AuthField,
    type AuthForm,
} from './auth-messages'

type Values<Field extends AuthField> = Record<Field, string>

interface Failure {
    fields: AuthField[]
    status?: number
}

const NO_FAILURE: Failure = { fields: [] }

const readValue = (form: HTMLFormElement, field: AuthField) => {
    const value = String(new FormData(form).get(field) ?? '')
    if (field === 'password') return value
    return field === 'code' ? cleanCode(value) : value.trim()
}

const isAuthField = (
    field: string | undefined,
    fields: AuthField[],
): field is AuthField => fields.includes(field as AuthField)

const focusField = (form: HTMLFormElement, field: AuthField | undefined) => {
    const input = field && form.elements.namedItem(field)
    if (input instanceof HTMLInputElement) input.focus()
}

const clearField = (form: HTMLFormElement, field: AuthField) => {
    const input = form.elements.namedItem(field)
    if (input instanceof HTMLInputElement) input.value = ''
}

/** Empties the password; everything else that was typed stays. */
export const clearPassword = (form: HTMLFormElement) => clearField(form, 'password')

/**
 * Checks and sends one of the forms about signing in, and keeps what went
 * wrong. The inputs are not controlled, so what was typed stays by itself.
 */
export const useAuthForm = <Field extends AuthField>({
    form,
    fields,
    send,
    isFilledOnly = [],
}: {
    form: AuthForm
    fields: Field[]
    /**
     * Called with checked values. Its `AuthRequestError` is shown. Go to another
     * page only if `isStillHere()`.
     */
    send: (
        values: Values<Field>,
        element: HTMLFormElement,
        isStillHere: () => boolean,
    ) => Promise<void>
    /** Fields that only must not be empty: an old password may be any. */
    isFilledOnly?: Field[]
}) => {
    const [busy, setBusy] = useState(false)
    const [failure, setFailure] = useState(NO_FAILURE)
    // State is a render late, and a second press can come before that.
    const sending = useRef(false)
    const formRef = useRef<HTMLFormElement>(null)
    const startWaiting = useStillHere()
    const hasCode = (fields as AuthField[]).includes('code')

    // A page that was left is only hidden. It comes back for another code, so
    // what belonged to the last one goes.
    useLayoutEffect(() => {
        const element = formRef.current
        return () => {
            setFailure(NO_FAILURE)
            if (!element || !hasCode) return
            clearField(element, 'code')
            clearPassword(element)
        }
    }, [hasCode])

    const check = (values: Values<Field>) => {
        const wrong = wrongFields(values)
        return fields.filter((field) =>
            isFilledOnly.includes(field) ? values[field] === '' : wrong.includes(field),
        )
    }

    const fail = (element: HTMLFormElement, next: Failure) => {
        setFailure(next)
        focusField(element, next.fields[0])
    }

    const handleError = (element: HTMLFormElement, error: unknown) => {
        if (!(error instanceof AuthRequestError))
            return fail(element, { fields: [], status: -1 })
        const { status, field } = error
        if (isAuthField(field, fields)) return fail(element, { fields: [field] })
        fail(element, { fields: [], status })
    }

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (sending.current) return
        const element = event.currentTarget
        const values = Object.fromEntries(
            fields.map((field) => [field, readValue(element, field)]),
        ) as Values<Field>
        const wrong = check(values)
        if (wrong.length > 0) return fail(element, { fields: wrong })

        const isStillHere = startWaiting()
        sending.current = true
        setBusy(true)
        setFailure(NO_FAILURE)
        try {
            await send(values, element, isStillHere)
        } catch (error) {
            if (isStillHere()) handleError(element, error)
        }
        sending.current = false
        setBusy(false)
    }

    return {
        formRef,
        busy,
        onSubmit,
        /** The status the backend refused with, unless it named a field. */
        status: failure.status,
        /** What to say above the form. */
        message:
            failure.status === undefined ? undefined : authMessage(failure.status, form),
        errorOf: (field: Field) =>
            failure.fields.includes(field) ? FIELD_MESSAGES[field] : undefined,
    }
}
