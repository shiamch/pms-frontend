import Link from 'next/link'
import { authHref } from '@/lib/student/login-href'
import { GoogleButton } from '../GoogleButton'
import { textLink } from '../styles'
import { AuthAlert, AuthFooter } from './AuthCard'
import { OrDivider } from './AuthFormShell'
import { SignedInGate } from './SignedInGate'
import { SignInForm } from './SignInForm'

/** Both ways to sign in, and the ways to go without. */
export const SignInPanel = ({
    returnTo,
    message,
}: {
    /** Already checked with `safeReturnTo`. */
    returnTo: string
    /** Why Google sent the visitor back. */
    message?: string
}) => (
    <SignedInGate returnTo={returnTo}>
        <p className="mt-2 text-soft">কোন lesson শেষ করেছেন, সব জায়গায় জমা থাকবে।</p>
        {message && <AuthAlert>{message}</AuthAlert>}
        <div className="mt-6">
            <GoogleButton returnTo={returnTo}>Google দিয়ে sign in</GoogleButton>
        </div>
        <OrDivider />
        <SignInForm returnTo={returnTo} />
        <AuthFooter>
            <p>
                Account নেই?{' '}
                <Link href={authHref('/signup', returnTo)} className={textLink}>
                    নতুন account খুলুন
                </Link>
            </p>
            <p>
                শুধু পড়তে account লাগে না।{' '}
                <Link href={returnTo} className={textLink}>
                    Sign in ছাড়াই পড়ুন
                </Link>
            </p>
        </AuthFooter>
    </SignedInGate>
)
