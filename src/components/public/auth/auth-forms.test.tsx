import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Activity, type ComponentType } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { testStudent } from '@/test/student-backend'

const push = vi.fn()
const replace = vi.fn()
const router = { push, replace }
vi.mock('next/navigation', () => ({
    usePathname: () => '/login',
    useRouter: () => router,
}))

const LESSON = '/courses/js/a'
const RETURN = `returnTo=${encodeURIComponent(LESSON)}`
const PASSWORD = 'my-password'

type FormProps = { returnTo: string }
const forms: Record<string, () => Promise<ComponentType<FormProps>>> = {
    signIn: async () => (await import('./SignInForm')).SignInForm,
    signUp: async () => (await import('./SignUpForm')).SignUpForm,
    code: async () => (await import('./CodeForm')).CodeForm,
    forgot: async () => (await import('./ForgotForm')).ForgotForm,
    reset: async () => (await import('./ResetForm')).ResetForm,
}

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const answer = (status: number, body: object = {}) =>
    fetchMock.mockImplementation(async () => Response.json(body, { status }))
const answerStudent = () => answer(200, { student: testStudent })
const refuseField = (path: string) =>
    answer(400, { errors: [{ type: 'field', path, msg: 'x' }] })

const requests = () =>
    fetchMock.mock.calls.map(([url, init]) => [
        url.split('/student-auth')[1],
        JSON.parse(String(init.body)) as object,
    ])

/** Renders a form with a line that says who is signed in. */
const renderForm = async (name: keyof typeof forms) => {
    vi.resetModules()
    const { useStudent } = await import('@/lib/student/StudentProvider')
    const Form = await forms[name]!()
    const Who = () => <p>{`who: ${useStudent().student?.name ?? 'nobody'}`}</p>
    return render(
        <>
            <Form returnTo={LESSON} />
            <Who />
        </>,
    )
}

const type = (label: string | RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
const press = (name: string) =>
    act(async () => fireEvent.click(screen.getByRole('button', { name })))

const typeSignUp = () => {
    type('নামের প্রথম অংশ', ' আব্দুর ')
    type('নামের শেষ অংশ', 'রহিম')
    type('Email', ' rahim@example.com ')
    type('Password', PASSWORD)
}

const expectSignedIn = () => {
    expect(screen.getByText(`who: ${testStudent.name}`)).toBeInTheDocument()
    expect(replace).toHaveBeenCalledExactlyOnceWith(LESSON)
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    sessionStorage.clear()
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
    vi.useRealTimers()
})

describe('SignInForm', () => {
    const fill = () => {
        type('Email', ' rahim@example.com ')
        type('Password', ' short ')
    }

    it('signs in and goes back to the page', async () => {
        answerStudent()
        await renderForm('signIn')
        fill()
        await press('Sign in')

        expect(requests()).toEqual([
            ['/signin', { email: 'rahim@example.com', password: ' short ' }],
        ])
        expect(fetchMock.mock.calls[0]![1].credentials).toBe('include')
        expectSignedIn()
        expect(screen.getByLabelText('Password')).toHaveValue('')
    })

    it('keeps the email and drops the password after a refusal', async () => {
        answer(400, { errors: [{ type: 'BadRequestError', path: '/signin' }] })
        await renderForm('signIn')
        fill()
        await press('Sign in')

        expect(screen.getByRole('alert')).toHaveTextContent('Email বা password মিলছে না।')
        expect(screen.getByLabelText('Email')).toHaveValue('rahim@example.com')
        expect(screen.getByLabelText('Password')).toHaveValue('')
        expect(replace).not.toHaveBeenCalled()
        expect(screen.getByText('who: nobody')).toBeInTheDocument()
    })

    it.each([
        [429, 'অনেকবার চেষ্টা হয়েছে'],
        [500, 'কিছু একটা ভুল হয়েছে'],
    ])('explains the status %s', async (status, text) => {
        answer(status)
        await renderForm('signIn')
        fill()
        await press('Sign in')
        expect(screen.getByRole('alert')).toHaveTextContent(text)
    })

    it('says when there is no connection', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
        await renderForm('signIn')
        fill()
        await press('Sign in')
        expect(screen.getByRole('alert')).toHaveTextContent('Internet')
        expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
    })

    it('marks empty fields without asking the backend', async () => {
        await renderForm('signIn')
        await press('Sign in')

        expect(screen.getByLabelText('Email')).toBeInvalid()
        expect(screen.getByLabelText('Email')).toHaveFocus()
        expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
            'Password লিখুন।',
        )
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('sends one request for two quick presses', async () => {
        answerStudent()
        await renderForm('signIn')
        fill()
        const form = screen.getByLabelText('Email').closest('form')!
        await act(async () => {
            fireEvent.submit(form)
            fireEvent.submit(form)
        })
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('never puts the password in an address', async () => {
        await renderForm('signIn')
        const form = screen.getByLabelText('Email').closest('form')
        expect(form).toHaveAttribute('method', 'post')
    })

    it('leads to a new password and back', async () => {
        await renderForm('signIn')
        expect(screen.getByRole('link', { name: 'ভুলে গেছেন?' })).toHaveAttribute(
            'href',
            `/forgot-password?${RETURN}`,
        )
    })
})

describe('SignUpForm', () => {
    it('asks for the code next', async () => {
        answer(202)
        await renderForm('signUp')
        typeSignUp()
        await press('Account খুলুন')

        expect(requests()).toEqual([
            [
                '/signup',
                {
                    firstName: 'আব্দুর',
                    lastName: 'রহিম',
                    email: 'rahim@example.com',
                    password: PASSWORD,
                },
            ],
        ])
        expect(push).toHaveBeenCalledExactlyOnceWith(`/signup/code?${RETURN}`)
        expect(sessionStorage).toHaveLength(1)
        expect(JSON.stringify({ ...sessionStorage })).not.toContain(PASSWORD)
        expect(screen.getByLabelText('Password')).toHaveValue('')
        expect(screen.getByLabelText('Email')).toHaveValue('rahim@example.com')
    })

    it.each([
        ['নামের প্রথম অংশ', ' '],
        ['নামের শেষ অংশ', 'x'.repeat(101)],
        ['Email', 'rahim@example'],
        ['Password', '1234567'],
        ['Password', 'ক'.repeat(25)],
    ])('marks %s when it is "%s"', async (label, value) => {
        await renderForm('signUp')
        typeSignUp()
        type(label, value)
        await press('Account খুলুন')

        expect(screen.getByLabelText(label)).toBeInvalid()
        expect(screen.getByLabelText(label)).toHaveFocus()
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('marks the field the backend refused, and keeps the rest', async () => {
        refuseField('email')
        await renderForm('signUp')
        typeSignUp()
        await press('Account খুলুন')

        expect(screen.getByLabelText('Email')).toBeInvalid()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.getByLabelText('নামের শেষ অংশ')).toHaveValue('রহিম')
        expect(push).not.toHaveBeenCalled()
    })

    it('says when mail cannot be sent', async () => {
        answer(503)
        await renderForm('signUp')
        typeSignUp()
        await press('Account খুলুন')
        expect(screen.getByRole('alert')).toHaveTextContent('এখন email পাঠানো যাচ্ছে না।')
    })
})

describe('CodeForm', () => {
    const LABEL = '৬ সংখ্যার code'
    const confirm = () => press('নিশ্চিত করুন')

    it.each(['123456', ' 123 456 ', '123-456', '১২৩৪৫৬'])(
        'accepts the code as "%s"',
        async (code) => {
            sessionStorage.setItem('pendingEmail', 'rahim@example.com')
            answerStudent()
            await renderForm('code')
            expect(screen.getByText('rahim@example.com')).toBeInTheDocument()
            type(LABEL, code)
            await confirm()

            expect(requests()).toEqual([['/signup/verify', { code: '123456' }]])
            expectSignedIn()
            expect(sessionStorage).toHaveLength(0)
        },
    )

    it('works without a remembered email', async () => {
        await renderForm('code')
        expect(screen.getByText(/আপনার email-এ/)).toBeInTheDocument()
    })

    it('marks a wrong code', async () => {
        refuseField('code')
        await renderForm('code')
        type(LABEL, '111111')
        await confirm()
        expect(screen.getByLabelText(LABEL)).toHaveAccessibleDescription(
            'Code মিলছে না। আবার দেখে লিখুন।',
        )
    })

    it.each([
        [410, 'আবার শুরু করুন', '/signup'],
        [409, 'Sign in-এ যান', '/login'],
    ])('shows the way out after a %s', async (status, name, path) => {
        answer(status)
        await renderForm('code')
        type(LABEL, '111111')
        await confirm()
        expect(screen.getByRole('link', { name })).toHaveAttribute(
            'href',
            `${path}?${RETURN}`,
        )
    })

    it('sends the code again, once a minute', async () => {
        vi.useFakeTimers()
        answer(202)
        await renderForm('code')
        const button = screen.getByRole('button', { name: 'আবার পাঠান' })
        await press('আবার পাঠান')

        expect(requests()).toEqual([['/code/resend', {}]])
        expect(screen.getByRole('status')).toHaveTextContent('নতুন code পাঠিয়েছি')
        act(() => vi.advanceTimersByTime(59_000))
        expect(button).toBeDisabled()
        act(() => vi.advanceTimersByTime(1_000))
        expect(button).toBeEnabled()
    })

    it('says why the code could not be sent again', async () => {
        answer(429)
        await renderForm('code')
        await press('আবার পাঠান')
        expect(screen.getByRole('status')).toHaveTextContent('অনেকবার চেষ্টা হয়েছে')
        expect(screen.getByRole('button', { name: 'আবার পাঠান' })).toBeEnabled()
    })
})

describe('ForgotForm', () => {
    it('asks for the code next', async () => {
        answer(202)
        await renderForm('forgot')
        type('Email', 'rahim@example.com')
        await press('Code পাঠান')

        expect(requests()).toEqual([['/password/forgot', { email: 'rahim@example.com' }]])
        expect(push).toHaveBeenCalledExactlyOnceWith(`/reset-password?${RETURN}`)
        expect(sessionStorage.getItem('pendingEmail')).toBe('rahim@example.com')
    })

    it('works when storage is off', async () => {
        const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('denied')
        })
        answer(202)
        await renderForm('forgot')
        type('Email', 'rahim@example.com')
        await press('Code পাঠান')
        expect(push).toHaveBeenCalledTimes(1)
        setItem.mockRestore()
    })
})

describe('ResetForm', () => {
    const fill = () => {
        type('৬ সংখ্যার code', '১২৩ ৪৫৬')
        type('নতুন password', PASSWORD)
    }

    it('sets the password and signs in', async () => {
        answerStudent()
        await renderForm('reset')
        fill()
        await press('Password বদলান')

        expect(requests()).toEqual([
            ['/password/reset', { code: '123456', password: PASSWORD }],
        ])
        expectSignedIn()
        await waitFor(() => expect(screen.getByLabelText('নতুন password')).toHaveValue(''))
    })

    it('keeps the new password when the code is wrong', async () => {
        refuseField('code')
        await renderForm('reset')
        fill()
        await press('Password বদলান')

        expect(screen.getByLabelText('৬ সংখ্যার code')).toBeInvalid()
        expect(screen.getByLabelText('নতুন password')).toHaveValue(PASSWORD)
    })

    it('offers a new code after a 410', async () => {
        answer(410)
        await renderForm('reset')
        fill()
        await press('Password বদলান')
        expect(screen.getByRole('link', { name: 'নতুন code নিন' })).toHaveAttribute(
            'href',
            `/forgot-password?${RETURN}`,
        )
    })
})

// Next.js keeps a page that was left, hidden, and shows it again as it was.
describe('a page that was left', () => {
    /** Renders a form that can be hidden and shown like a page. */
    const renderPage = async (name: keyof typeof forms) => {
        vi.resetModules()
        const { useStudent } = await import('@/lib/student/StudentProvider')
        const Form = await forms[name]!()
        const Who = () => <p>{`who: ${useStudent().student?.name ?? 'nobody'}`}</p>
        const page = (mode: 'visible' | 'hidden') => (
            <>
                <Activity mode={mode}>
                    <Form returnTo={LESSON} />
                </Activity>
                <a href="#other">other page</a>
                <Who />
            </>
        )
        const { rerender } = render(page('visible'))
        return {
            hide: () => rerender(page('hidden')),
            show: () => rerender(page('visible')),
        }
    }

    it('forgets the old failure, code and password', async () => {
        answer(410)
        const { hide, show } = await renderPage('reset')
        type('৬ সংখ্যার code', '111111')
        type('নতুন password', PASSWORD)
        await press('Password বদলান')
        expect(screen.getByRole('alert')).toBeInTheDocument()
        hide()
        show()

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.getByLabelText('৬ সংখ্যার code')).toHaveValue('')
        expect(screen.getByLabelText('নতুন password')).toHaveValue('')
    })

    it('can send a code again for the next request', async () => {
        answer(202)
        const { hide, show } = await renderPage('code')
        await press('আবার পাঠান')
        hide()
        show()

        expect(screen.getByRole('button', { name: 'আবার পাঠান' })).toBeEnabled()
        expect(screen.getByRole('status')).toBeEmptyDOMElement()
    })

    const slowAnswer = () => {
        let finish: (response: Response) => void = () => {}
        fetchMock.mockImplementation(
            () => new Promise<Response>((resolve) => (finish = resolve)),
        )
        return (status: number, body: object = {}) =>
            act(async () => finish(Response.json(body, { status })))
    }

    it.each(['hidden', 'being left'])('does not pull back when %s', async (how) => {
        const finish = slowAnswer()
        const { hide } = await renderPage('signUp')
        typeSignUp()
        await press('Account খুলুন')
        if (how === 'hidden') hide()
        else fireEvent.click(screen.getByText('other page'))
        await finish(202)

        expect(push).not.toHaveBeenCalled()
    })

    it('still signs in when the sign-in ends after leaving', async () => {
        const finish = slowAnswer()
        await renderPage('signIn')
        type('Email', 'rahim@example.com')
        type('Password', PASSWORD)
        await press('Sign in')
        fireEvent.click(screen.getByText('other page'))
        await finish(200, { student: testStudent })

        expect(screen.getByText(`who: ${testStudent.name}`)).toBeInTheDocument()
        expect(replace).not.toHaveBeenCalled()
    })
})
