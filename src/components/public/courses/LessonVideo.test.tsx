import { render } from '@testing-library/react'
import { Activity } from 'react'
import { describe, expect, it } from 'vitest'
import { LessonVideo } from './LessonVideo'

const video = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
        <LessonVideo videoId="dQw4w9WgXcQ" title="Intro" />
    </Activity>
)

describe('LessonVideo', () => {
    it('embeds the video from the no-cookie host', () => {
        const { container } = render(<LessonVideo videoId="dQw4w9WgXcQ" title="Intro" />)
        const frame = container.querySelector('iframe')!

        expect(frame).toHaveAttribute(
            'src',
            'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
        )
        expect(frame).toHaveAttribute('title', 'Intro')
        expect(frame).toHaveAttribute('loading', 'lazy')
        expect(frame).toHaveAttribute('allowfullscreen')
        expect(frame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
    })

    it('renders nothing without a video', () => {
        const { container } = render(<LessonVideo videoId={null} title="Intro" />)
        expect(container).toBeEmptyDOMElement()
    })

    it('stops playback while the page is hidden and comes back after', async () => {
        const { container, rerender, findByTitle } = render(video('visible'))

        rerender(video('hidden'))
        await expect.poll(() => container.querySelector('iframe')).toBeNull()

        rerender(video('visible'))
        expect(await findByTitle('Intro')).toBeInTheDocument()
    })
})
