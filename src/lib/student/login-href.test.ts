import { describe, expect, it } from 'vitest'
import { loginHref, safeReturnTo } from './login-href'

const returnToOf = (href: string) =>
    new URLSearchParams(href.slice(href.indexOf('?'))).get('returnTo')

describe('loginHref', () => {
    it.each(['/courses/আ?x=1', `/courses/${encodeURIComponent('আ')}?x=1&y=a%20b`])(
        'round-trips %s',
        (path) => {
            const href = loginHref(path)
            expect(href.startsWith('/login?returnTo=')).toBe(true)
            expect(returnToOf(href)).toBe(path)
        },
    )
})

describe('safeReturnTo', () => {
    it.each([
        '/',
        '/courses/আ/পাঠ',
        `/courses/${encodeURIComponent('আ')}?x=1#top`,
        '/administration',
    ])('keeps %s', (path) => {
        expect(safeReturnTo(path)).toBe(path)
    })

    it.each([
        undefined,
        ['/courses/a', '/courses/b'],
        '',
        'courses',
        'https://evil.test',
        'javascript:alert(1)',
        '//evil.test',
        '/\\evil.test',
        '/\t/evil.test',
        '/%2Fevil.test',
        '/%E0%A4%A',
        '/admin',
        '/admin?x=1',
        '/Admin/blogs',
        '/%61dmin',
        '/courses/../admin',
        '/courses/..%2Fadmin',
    ])('replaces %s with /courses', (value) => {
        expect(safeReturnTo(value)).toBe('/courses')
    })
})
