import { Hind_Siliguri, Inter, JetBrains_Mono } from 'next/font/google'

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })
const hindSiliguri = Hind_Siliguri({
    variable: '--font-hind-siliguri',
    subsets: ['bengali'],
    weight: ['400', '500', '600', '700'],
})
const jetBrainsMono = JetBrains_Mono({
    variable: '--font-jetbrains-mono',
    subsets: ['latin'],
})

/** Class that makes the fonts of the public site available to `.site`. */
export const siteFontClass = [inter, hindSiliguri, jetBrainsMono]
    .map(({ variable }) => variable)
    .join(' ')
