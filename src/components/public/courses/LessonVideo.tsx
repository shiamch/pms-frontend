'use client'

import { useCallback, useState } from 'react'

// Cache Components only hides a page you leave (Activity), and a hidden iframe
// keeps playing. So the player is removed while its page is hidden.
const Player = ({ videoId, title }: { videoId: string; title: string }) => {
    const [shown, setShown] = useState(true)

    // React detaches refs when a page is hidden and attaches them when it returns.
    const followVisibility = useCallback(() => {
        setShown(true)
        return () => setShown(false)
    }, [])

    return (
        <div
            ref={followVisibility}
            className="mb-8 aspect-video overflow-hidden rounded-lg bg-neutral-900"
        >
            {shown && (
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`}
                    title={title}
                    loading="lazy"
                    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="h-full w-full"
                />
            )}
        </div>
    )
}

/** The lesson's YouTube video. Renders nothing when the lesson has none. */
export const LessonVideo = ({
    videoId,
    title,
}: {
    videoId: string | null
    title: string
}) => (videoId ? <Player videoId={videoId} title={title} /> : null)
