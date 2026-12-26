import content from '@/content/admin.json'

const toneClass: Record<string, string> = {
    good: 'text-green-700',
    warn: 'text-yellow-700',
}

/** Four summary cards. Static numbers from `src/content/admin.json` for now. */
export const StatCards = () => (
    <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {content.stats.map((stat) => (
            <div
                key={stat.label}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-3.5"
            >
                <div className="text-xs text-zinc-500">{stat.label}</div>
                <div className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
                    {stat.value}
                </div>
                <div className={`text-xs ${toneClass[stat.tone] ?? 'text-zinc-500'}`}>
                    {stat.note}
                </div>
            </div>
        ))}
    </div>
)
