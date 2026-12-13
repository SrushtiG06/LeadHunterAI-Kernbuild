export default function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 80 ? 'bg-burnt text-champagne-light'
    : score >= 60 ? 'bg-white/10 text-champagne-light'
    : 'bg-white/[0.12] text-champagne/60 border border-white/15';
  return <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums ${tone}`}>{score}</span>;
}
