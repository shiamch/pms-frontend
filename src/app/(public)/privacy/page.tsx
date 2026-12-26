import type { Metadata } from 'next'
import { Container } from '@/components/public/Container'
import { env } from '@/lib/env'

/** Metadata of the privacy page. */
export const metadata: Metadata = {
    title: 'Privacy',
    description: 'Sign in করলে এই site আপনার কোন তথ্য রাখে, আর কেন।',
    alternates: { canonical: '/privacy' },
}

const Contact = () => {
    if (!env.contactEmail) return <>এই site-এর মালিককে জানান</>
    return (
        <>
            <a href={`mailto:${env.contactEmail}`}>{env.contactEmail}</a> ঠিকানায় লিখুন
        </>
    )
}

/** `/privacy`: what is stored about students and how to have it deleted. */
const PrivacyPage = () => (
    <Container size="reading" className="py-10 lg:py-14">
        <article className="prose max-w-none break-words">
            <h1>Privacy</h1>
            <p>
                এই site-এর সবকিছু account ছাড়াই পড়া যায়। আপনার তথ্য রাখা হয় শুধু sign in করলে।
            </p>
            <h2>Sign in করলে কী রাখা হয়</h2>
            <ul>
                <li>আপনার নাম আর email ঠিকানা</li>
                <li>
                    Password দিয়ে account খুললে password-এর একটা hash। এটা থেকে আসল
                    password পড়া যায় না।
                </li>
                <li>
                    Google দিয়ে sign in করলে আপনার Google account-এর id আর profile ছবির
                    link
                </li>
                <li>কোন lesson শেষ করেছেন, আর কখন</li>
            </ul>
            <p>
                Google দিয়ে sign in করলে নাম, email আর ছবি Google পাঠায়। আপনার Google
                password এই site কখনো দেখতে পায় না।
            </p>
            <h2>Email-এ পাঠানো code</h2>
            <p>
                Account খোলা বা password বদলানোর সময় আপনার email-এ একটা code যায়। Email
                পাঠায় আলাদা একটা mail service, তাই সেটা আপনার email ঠিকানা আর ওই email-এর
                লেখা পায়। Code দিয়ে শেষ না করলে আপনার দেওয়া তথ্য কাজে লাগে না। সেটা অন্তত এক
                দিন পর, নতুন কেউ code চাইলে মুছে যায়।
            </p>
            <h2>কেন রাখা হয়</h2>
            <p>
                আবার sign in করলে আপনাকে চেনার জন্য, কে sign in করা আছেন তা দেখানোর জন্য, আর
                course-এ আপনার progress জমা রাখার জন্য।
            </p>
            <h2>Cookie</h2>
            <p>
                একটা session cookie আপনাকে sign in করা অবস্থায় রাখে। Log out করলে সেটা মুছে
                যায়। Google দিয়ে sign in করার সময়, অথবা code-এর জন্য অপেক্ষার সময়, আরেকটা
                cookie ওই ধাপটাকে নিরাপদ রাখে। সেটা ১০ থেকে ১৫ মিনিট থাকে। Code যে email-এ
                গেছে তা দেখানোর জন্য সেটা আপনার browser-এ রাখা হয়, tab বন্ধ করলে মুছে যায়।
            </p>
            <h2>YouTube video আর profile ছবি</h2>
            <p>
                কিছু lesson-এ video আছে। Video আসে YouTube থেকে, তাই আপনি সেটা খুলেছেন তা
                YouTube দেখতে পায়, আর সেখানে YouTube-এর নিজের privacy policy চলে। Sign in
                করা থাকলে আপনার profile ছবি Google থেকে আসে।
            </p>
            <h2>আপনার তথ্য মুছতে চাইলে</h2>
            <p>
                আপনার account আর তার সাথে রাখা সবকিছু মুছে ফেলতে চাইলে <Contact />।
            </p>
        </article>
    </Container>
)

export default PrivacyPage
