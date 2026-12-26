import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { env } from '@/lib/env'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
    metadataBase: new URL(env.siteUrl),
    title: { default: env.siteName, template: `%s | ${env.siteName}` },
    description: 'বাংলায় programming-এর ফ্রি course। পড়া শুরু করতে account লাগে না।',
    openGraph: { siteName: env.siteName, type: 'website' },
}

const RootLayout = ({ children }: LayoutProps<'/'>) => (
    <html
        lang="en"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
        <body className="flex min-h-full flex-col">{children}</body>
    </html>
)

export default RootLayout
