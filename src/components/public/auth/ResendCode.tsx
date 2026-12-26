'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { AuthRequestError, resendCode } from '@/lib/student/auth-api'
import { textLink } from '../styles'
import { useStillHere } from '../use-still-here'
import { authMessage } from './auth-messages'

const WAIT_MS = 60_000

/** Mails a new code, at most once a minute. */
export const ResendCode = () => {
    const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
    const [message, setMessage] = useState('')
    const startWaiting = useStillHere()

    // The page is only hidden when it is left, and may come back for another code.
    useLayoutEffect(
        () => () => {
            setState('idle')
            setMessage('')
        },
        [],
    )

    useEffect(() => {
        if (state !== 'sent') return
        const timer = setTimeout(() => {
            setState('idle')
            setMessage('')
        }, WAIT_MS)
        return () => clearTimeout(timer)
    }, [state])

    const handleClick = async () => {
        const isStillHere = startWaiting()
        setState('sending')
        setMessage('')
        try {
            await resendCode()
            if (!isStillHere()) return setState('idle')
            setState('sent')
            setMessage('নতুন code পাঠিয়েছি। আগেরটা আর কাজ করবে না।')
        } catch (error) {
            setState('idle')
            if (!isStillHere()) return
            const status = error instanceof AuthRequestError ? error.status : -1
            setMessage(authMessage(status, 'code'))
        }
    }

    return (
        <>
            <p>
                Email আসেনি? Spam folder দেখুন, অথবা{' '}
                <button
                    type="button"
                    onClick={handleClick}
                    disabled={state !== 'idle'}
                    className={`${textLink} disabled:text-muted disabled:no-underline`}
                >
                    আবার পাঠান
                </button>
                ।
            </p>
            <p role="status" className="font-medium text-ink">
                {message}
            </p>
        </>
    )
}
