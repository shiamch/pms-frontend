/** The fields of the forms about signing in. */
export type AuthField = 'firstName' | 'lastName' | 'email' | 'password' | 'code'

/** Which form was sent; some answers mean something else in another form. */
export type AuthForm = 'signIn' | 'signUp' | 'code' | 'forgot' | 'reset'

const MIN_PASSWORD = 8
/** The most the backend's password hash can read. */
const MAX_PASSWORD_BYTES = 72

/** What to say beside a field that was refused. */
export const FIELD_MESSAGES: Record<AuthField, string> = {
    firstName: 'নামের প্রথম অংশ লিখুন, ১০০ অক্ষরের মধ্যে।',
    lastName: 'নামের শেষ অংশ লিখুন, ১০০ অক্ষরের মধ্যে।',
    email: 'সঠিক email লিখুন।',
    password: 'অন্তত ৮ অক্ষরের password দিন, খুব বেশি লম্বা নয়।',
    code: 'Code মিলছে না। আবার দেখে লিখুন।',
}

const STATUS_MESSAGES: Record<number, string> = {
    0: 'যোগাযোগ করা যাচ্ছে না। Internet সংযোগ দেখে আবার চেষ্টা করুন।',
    409: 'এই email দিয়ে এর মধ্যে account হয়ে গেছে। Sign in করুন।',
    410: 'এই code আর কাজ করবে না।',
    429: 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
    503: 'এখন email পাঠানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।',
}

/** What to say above a form when the backend refused it. */
export const authMessage = (status: number, form: AuthForm) => {
    if (status === 400 && form === 'signIn') return 'Email বা password মিলছে না।'
    return STATUS_MESSAGES[status] ?? 'কিছু একটা ভুল হয়েছে। একটু পরে আবার চেষ্টা করুন।'
}

/** The code as digits: people paste spaces, and may type Bangla digits. */
export const cleanCode = (text: string) =>
    text
        .replace(/[\s-]/g, '')
        .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))

const isGoodPassword = (password: string) =>
    [...password].length >= MIN_PASSWORD &&
    new TextEncoder().encode(password.normalize('NFC')).length <= MAX_PASSWORD_BYTES

const isName = (name: string) => name !== '' && name.length <= 100

const CHECKS: Record<AuthField, (value: string) => boolean> = {
    firstName: isName,
    lastName: isName,
    email: (value) => /^\S+@\S+\.\S+$/.test(value),
    password: isGoodPassword,
    code: (value) => /^\d{6}$/.test(value),
}

/** The fields that cannot be right, before asking the backend. */
export const wrongFields = (values: Partial<Record<AuthField, string>>) =>
    (Object.keys(values) as AuthField[]).filter(
        (field) => !CHECKS[field](values[field] ?? ''),
    )
