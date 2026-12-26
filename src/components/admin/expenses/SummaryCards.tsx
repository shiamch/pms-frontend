import { formatTaka } from '@/lib/admin/money'
import { formatMonth, ordinalDay, shiftMonth } from '@/lib/admin/month'
import type { ExpenseDashboard } from '@/types/expense'

type Tone = 'good' | 'warn' | 'muted'

const toneClass: Record<Tone, string> = {
    good: 'text-green-700',
    warn: 'text-yellow-700',
    muted: 'text-zinc-500',
}

interface Card {
    label: string
    value: string
    note: string
    tone: Tone
}

/** One sentence comparing this month's spending with the same days of last month. */
const comparisonNote = (
    month: string,
    { throughDay, previousSpent, difference }: ExpenseDashboard['comparison'],
): Pick<Card, 'note' | 'tone'> => {
    const previous = formatMonth(shiftMonth(month, -1)).split(' ')[0]
    const upTo = `up to the ${ordinalDay(throughDay)}`
    if (difference === 0) {
        return previousSpent === 0
            ? { note: 'No spending yet', tone: 'muted' }
            : { note: `Same as ${previous}, ${upTo}`, tone: 'muted' }
    }
    const amount = formatTaka(Math.abs(difference))
    return difference < 0
        ? { note: `${amount} less than ${previous}, ${upTo}`, tone: 'good' }
        : { note: `${amount} more than ${previous}, ${upTo}`, tone: 'warn' }
}

/** Budget, spent, still due and what is left for the month. */
export const SummaryCards = ({ dashboard }: { dashboard: ExpenseDashboard }) => {
    const { summary, comparison, pendingRecurring, month } = dashboard
    const hasBudget = summary.budget !== null
    const remaining = summary.remaining ?? 0

    const cards: Card[] = [
        {
            label: 'Budget',
            value: hasBudget ? formatTaka(summary.budget ?? 0) : 'Not set',
            note: hasBudget ? 'Sum of category budgets' : 'No budget for this month',
            tone: 'muted',
        },
        {
            label: 'Spent',
            value: formatTaka(summary.spent),
            ...comparisonNote(month, comparison),
        },
        {
            label: 'Still due',
            value: formatTaka(summary.upcoming),
            note:
                pendingRecurring.length === 0
                    ? 'Nothing left to pay'
                    : `${pendingRecurring.length} recurring ${pendingRecurring.length === 1 ? 'payment' : 'payments'}`,
            tone: 'muted',
        },
        {
            label: 'Left to spend',
            value: hasBudget ? formatTaka(remaining) : '—',
            note: !hasBudget
                ? 'Set a budget to see this'
                : remaining < 0
                  ? 'Over budget'
                  : 'After paying what is due',
            tone: !hasBudget ? 'muted' : remaining < 0 ? 'warn' : 'good',
        },
    ]

    return (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => (
                <div
                    key={card.label}
                    className="rounded-lg border border-zinc-200 bg-white px-4 py-3.5"
                >
                    <div className="text-xs text-zinc-500">{card.label}</div>
                    <div className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
                        {card.value}
                    </div>
                    <div className={`text-xs ${toneClass[card.tone]}`}>{card.note}</div>
                </div>
            ))}
        </div>
    )
}
