import { Icon } from './Icon'
import { primaryButton } from './styles'

/** Plain GET search form, works without JavaScript. */
export const SearchForm = ({
    action,
    label,
    placeholder,
    q = '',
}: {
    action: '/courses' | '/blog'
    /** Name of the field for screen readers. */
    label: string
    placeholder: string
    q?: string
}) => (
    <form
        action={action}
        method="get"
        role="search"
        className="flex w-full rounded-[14px] border-2 border-brand bg-white p-1.5"
    >
        <label htmlFor="q" className="flex items-center px-3 text-brand">
            <Icon name="search" className="size-6" />
            <span className="sr-only">{label}</span>
        </label>
        <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={placeholder}
            className="min-h-12 min-w-0 flex-1 bg-transparent text-lg placeholder:text-muted"
        />
        <button type="submit" className={primaryButton}>
            খুঁজুন
        </button>
    </form>
)
