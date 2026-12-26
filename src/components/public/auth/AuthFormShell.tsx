import type { FormEventHandler, ReactNode, RefObject } from 'react'
import { primaryButton } from '../styles'
import { AuthAlert } from './AuthCard'

/** A form about signing in: what went wrong, the fields, and one button. */
export const AuthFormShell = ({
    formRef,
    onSubmit,
    busy,
    message,
    help,
    submit,
    children,
}: {
    formRef: RefObject<HTMLFormElement | null>
    onSubmit: FormEventHandler<HTMLFormElement>
    busy: boolean
    message?: string
    /** A way out, after the message. */
    help?: ReactNode
    /** Text of the button. */
    submit: string
    children: ReactNode
}) => (
    // `post`, so that a form sent before the page is ready never puts a
    // password in the address.
    <form ref={formRef} method="post" noValidate onSubmit={onSubmit}>
        {message && (
            <AuthAlert>
                {message} {help}
            </AuthAlert>
        )}
        <div className="mt-5 space-y-4.5">{children}</div>
        <button
            type="submit"
            disabled={busy}
            className={`${primaryButton} mt-5.5 min-h-13.5 w-full text-lg`}
        >
            {busy ? 'একটু অপেক্ষা করুন…' : submit}
        </button>
    </form>
)

/** "Or", between Google and the form. */
export const OrDivider = () => (
    <p className="mt-6 flex items-center gap-4 text-base text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        অথবা
    </p>
)
