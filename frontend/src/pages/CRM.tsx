import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GripVertical } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import ScoreBadge from '../components/ScoreBadge';
import { useLeads } from '../context/LeadsContext';
import { LEAD_STATUSES, type LeadStatus } from '../types';

export default function CRM() {
  const { leads, loading, moveLead } = useLeads();
  const [over, setOver] = useState<LeadStatus | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  return (
    <div>
      <p className="mb-4 text-sm text-champagne/60">Drag a card to another column to update its status.</p>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {LEAD_STATUSES.map((s, i) => {
          const items = leads.filter((l) => l.status === s);
          return (
            <div key={s} onDragOver={(e) => { e.preventDefault(); setOver(s); }} onDragLeave={() => setOver(null)}
              onDrop={(e) => { moveLead(e.dataTransfer.getData('text/plain'), s); setOver(null); }}
              className="w-64 shrink-0 animate-rise" style={{ animationDelay: `${i * 70}ms` }}>
              <GlassCard className={`min-h-[16rem] p-4 ${over === s ? 'scale-[1.02] border-burnt/40 bg-white/[0.12] ring-2 ring-burnt/20' : ''}`}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-semibold text-champagne-light">{s}</h2>
                  <span key={items.length} className="animate-pop rounded-full border border-champagne/40 bg-champagne/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-champagne-light">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((l) => (
                    <div key={l.id} draggable
                      onDragStart={(e) => { e.dataTransfer.setData('text/plain', l.id); setDragging(l.id); }}
                      onDragEnd={() => setDragging(null)}
                      className={`animate-pop cursor-grab rounded-xl border border-white/20 bg-smoke-dark/80 p-3 text-sm text-champagne-light shadow-md transition-all hover:-translate-y-0.5 hover:border-champagne/40 hover:bg-smoke-light/80 hover:shadow-lg active:cursor-grabbing ${dragging === l.id ? 'rotate-2 opacity-50' : ''}`}>
                      <div className="flex items-center gap-2">
                        <GripVertical size={14} className="shrink-0 text-champagne-light" />
                        <Link to={`/leads/${l.id}`} className="flex-1 truncate font-semibold text-champagne-light hover:underline">{l.companyName}</Link>
                        <ScoreBadge score={l.score} />
                      </div>
                      <p className="mt-1 pl-5 text-xs text-champagne/85">{l.industry}</p>
                    </div>
                  ))}
                  {items.length === 0 && <p className="rounded-xl border border-dashed border-white/25 bg-smoke-dark/30 p-4 text-center text-xs text-champagne/80">{loading ? 'Loading leads…' : 'Drop leads here'}</p>}
                </div>
              </GlassCard>
            </div>
          );
        })}
      </div>
    </div>
  );
}
