import type { Metadata } from 'next'
import { env } from '@/lib/env'

/** Metadata of the privacy page. */
export const metadata: Metadata = {
    title: 'Privacy',
    description: 'What this site stores about you when you sign in, and why.',
    alternates: { canonical: '/privacy' },
}

const Contact = () => {
    if (!env.contactEmail) return <>ask the owner of this site</>
    return (
        <>
            write to <a href={`mailto:${env.contactEmail}`}>{env.contactEmail}</a>
        </>
    )
}

/** `/privacy`: what is stored about students and how to have it deleted. */
const PrivacyPage = () => (
    <article className="prose prose-neutral max-w-none break-words">
        <h1>Privacy</h1>
        <p>
            You can read everything on this site without an account. Data about you is
            stored only if you sign in.
        </p>
        <h2>What is stored when you sign in</h2>
        <ul>
            <li>Your name, email address and the link to your profile picture</li>
            <li>The id of your Google account</li>
            <li>The lessons you marked as completed, and when</li>
        </ul>
        <p>
            Google sends the first two when you sign in. This site never sees your Google
            password.
        </p>
        <h2>Why</h2>
        <p>
            To recognise you when you sign in again, to show who is signed in, and to keep
            your progress in the courses.
        </p>
        <h2>Cookies</h2>
        <p>
            One session cookie keeps you signed in. It is removed when you log out. While
            you are signing in, a second cookie protects that step; it lasts at most 10
            minutes.
        </p>
        <h2>YouTube videos and profile pictures</h2>
        <p>
            Some lessons contain a video. It loads from YouTube, so YouTube can see that
            you opened it, and its own privacy policy applies. When you are signed in,
            your profile picture loads from Google.
        </p>
        <h2>Deleting your data</h2>
        <p>
            To have your account and everything stored with it deleted, <Contact />.
        </p>
    </article>
)

export default PrivacyPage
