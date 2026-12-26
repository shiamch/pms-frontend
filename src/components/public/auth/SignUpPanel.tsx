import Link from 'next/link'
import { loginHref } from '@/lib/student/login-href'
import { GoogleButton } from '../GoogleButton'
import { textLink } from '../styles'
import { AuthFooter } from './AuthCard'
import { OrDivider } from './AuthFormShell'
import { SignedInGate } from './SignedInGate'
import { SignUpForm } from './SignUpForm'

/** Both ways to get an account. */
export const SignUpPanel = ({
    returnTo,
}: {
    /** Already checked with `safeReturnTo`. */
    returnTo: string
}) => (
    <SignedInGate returnTo={returnTo}>
        <p className="mt-2 text-soft">ফ্রি। শুধু progress জমা রাখতে লাগে, পড়তে নয়।</p>
        <div className="mt-6">
            <GoogleButton returnTo={returnTo}>Google দিয়ে শুরু করুন</GoogleButton>
        </div>
        <OrDivider />
        <SignUpForm returnTo={returnTo} />
        <AuthFooter>
            <p>
                আগে থেকেই account আছে?{' '}
                <Link href={loginHref(returnTo)} className={textLink}>
                    Sign in করুন
                </Link>
            </p>
            <p>
                আপনার কী তথ্য রাখি, দেখুন{' '}
                <Link href="/privacy" className={textLink}>
                    Privacy
                </Link>
                -তে।
            </p>
        </AuthFooter>
    </SignedInGate>
)
