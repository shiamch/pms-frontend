import type { MetadataRoute } from 'next'
import { env } from '@/lib/env'

/** robots.txt: index the public site, keep crawlers out of the admin panel and sign-in. */
const robots = (): MetadataRoute.Robots => ({
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/login'] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
})

export default robots
