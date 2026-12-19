import type { LucideIcon } from 'lucide-react';
import GlassCard from './GlassCard';
import { useCountUp } from '../hooks/useCountUp';

interface StatCardProps { label: string; value: number; suffix?: string; note: string; icon: LucideIcon; highlight?: boolean; delay?: number; loading?: boolean }

export default function StatCard({ label, value, suffix = '', note, icon: Icon, highlight = false, delay = 0, loading = false }: StatCardProps) {
  const n = useCountUp(value);
  return (
    <GlassCard dark={highlight} interactive className="group animate-rise p-5" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-start justify-between">
        <p className={`text-sm ${highlight ? 'text-champagne-light/80' : 'text-champagne/60'}`}>{label}</p>
        <Icon size={18} className={`transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125 ${highlight ? 'text-champagne' : 'text-burnt'}`} />
      </div>
      <p className={`mt-3 text-3xl font-semibold tabular-nums ${highlight ? 'text-champagne' : 'text-champagne-light'}`}>{loading ? '…' : n}{loading ? '' : suffix}</p>
      <p className={`mt-1 text-xs ${highlight ? 'text-champagne-light/70' : 'text-champagne/60'}`}>{note}</p>
    </GlassCard>
  );
}
