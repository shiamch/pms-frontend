import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import type { AuthField } from './auth-messages'

/** A labelled input with an optional hint, and what is wrong with it. */
export const FormField = ({
    name,
    label,
    aside,
    hint,
    error,
    className = '',
    ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'name'> & {
    name: AuthField
    label: string
    /** Shown at the end of the label's line. */
    aside?: ReactNode
    hint?: string
    error?: string
}) => {
    const id = useId()
    const note = error ?? hint
    return (
        <div>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4">
                <label htmlFor={id} className="font-semibold">
                    {label}
                </label>
                {aside}
            </div>
            <input
                {...input}
                id={id}
                name={name}
                aria-invalid={Boolean(error)}
                aria-describedby={note ? `${id}-note` : undefined}
                className={`min-h-12.5 w-full rounded-[10px] border border-line-strong bg-white px-3.5 aria-invalid:border-2 aria-invalid:border-red-700 ${className}`}
            />
            {note && (
                <p
                    id={`${id}-note`}
                    className={`mt-1 text-base ${error ? 'text-red-700' : 'text-muted'}`}
                >
                    {note}
                </p>
            )}
        </div>
    )
}

/** The field for the code from a mail. */
export const CodeField = ({ error }: { error?: string }) => (
    <FormField
        name="code"
        label="৬ সংখ্যার code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        error={error}
        className="text-center text-[1.625rem] font-semibold tracking-[0.35em]"
    />
)

/** The field for a password that is being chosen. */
export const NewPasswordField = ({
    label,
    hint,
    error,
}: {
    label: string
    hint: string
    error?: string
}) => (
    <FormField
        name="password"
        label={label}
        type="password"
        autoComplete="new-password"
        hint={hint}
        error={error}
    />
)
