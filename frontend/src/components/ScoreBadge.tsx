export default function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 80 ? 'border-burnt-light bg-burnt text-champagne-light'
    : score >= 60 ? 'border-champagne/40 bg-champagne/15 text-champagne-light'
    : 'border-white/30 bg-smoke-light text-champagne-light';
  return <span className={`inline-flex min-w-12 items-center justify-center rounded-lg border px-3 py-1.5 text-sm font-bold tabular-nums shadow-sm ${tone}`}>{score}</span>;
}
