import type { NextConfig } from 'next'

const backendOrigin = new URL(
    process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:5600/api/v1',
).origin

const isDev = process.env.NODE_ENV === 'development'

const contentSecurityPolicy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    'frame-src https://www.youtube-nocookie.com',
    `connect-src 'self' ${backendOrigin}${isDev ? ' ws:' : ''}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
].join('; ')

const securityHeaders = [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
    output: 'standalone',
    cacheComponents: true,
    partialPrefetching: true,
    poweredByHeader: false,
    turbopack: {
        rules: {
            '*.css': {
                loaders: ['@tailwindcss/turbopack'],
                as: '*.css',
            },
        },
    },
    headers: async () => [{ source: '/:path*', headers: securityHeaders }],
}

export default nextConfig
