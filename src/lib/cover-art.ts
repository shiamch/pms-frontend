/** The drawings a course without a cover picture can get. */
export type CoverArt = 'js' | 'html' | 'react' | 'ts' | 'node' | 'git' | 'book'

// The first match wins. `js` comes last, because "Node.js" contains it too.
const WORDS: [CoverArt, RegExp][] = [
    ['ts', /\b(typescript|ts)\b/i],
    ['node', /\b(node|express|api|backend)\b/i],
    ['react', /\b(react|next)\b/i],
    ['html', /\b(html|css|tailwind)\b/i],
    ['git', /\b(git|github)\b/i],
    ['js', /\b(javascript|js)\b/i],
]

/** Picks a drawing from the whole words of a course title. */
export const coverArt = (title: string): CoverArt =>
    WORDS.find(([, words]) => words.test(title))?.[0] ?? 'book'
