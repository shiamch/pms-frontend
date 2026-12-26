import Link from 'next/link'
import { Container } from './Container'
import { secondaryButton } from './styles'

/** Shown for an address that leads to nothing, or to something unpublished. */
export const NotFoundMessage = ({
    title,
    href,
    back,
}: {
    title: string
    /** Where to go instead, and what the link says. */
    href: string
    back: string
}) => (
    <Container className="py-20 text-center">
        <h1 className="text-[2rem] leading-tight font-bold">{title}</h1>
        <p className="mt-2 mb-7 text-soft">হয়তো সরানো হয়েছে, অথবা এখন আর প্রকাশিত নেই।</p>
        <Link href={href} className={secondaryButton}>
            {back}
        </Link>
    </Container>
)
