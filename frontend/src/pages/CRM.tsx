import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GripVertical } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import ScoreBadge from '../components/ScoreBadge';
import { useLeads } from '../context/LeadsContext';
import { LEAD_STATUSES, type LeadStatus } from '../types';

export default function CRM() {
  const { leads, moveLead } = useLeads();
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
                  <h2 className="font-semibold">{s}</h2>
                  <span key={items.length} className="animate-pop rounded-full bg-burnt/10 px-2 text-xs tabular-nums text-burnt">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((l) => (
                    <div key={l.id} draggable
                      onDragStart={(e) => { e.dataTransfer.setData('text/plain', l.id); setDragging(l.id); }}
                      onDragEnd={() => setDragging(null)}
                      className={`animate-pop cursor-grab rounded-xl bg-white/[0.12] p-3 text-sm shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing ${dragging === l.id ? 'rotate-2 opacity-50' : ''}`}>
                      <div className="flex items-center gap-2">
                        <GripVertical size={14} className="text-champagne" />
                        <Link to={`/leads/${l.id}`} className="flex-1 truncate font-medium hover:underline">{l.companyName}</Link>
                        <ScoreBadge score={l.score} />
                      </div>
                      <p className="mt-1 pl-5 text-xs text-champagne/60">{l.industry}</p>
                    </div>
                  ))}
                  {items.length === 0 && <p className="rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-champagne/60">Drop leads here</p>}
                </div>
              </GlassCard>
            </div>
          );
        })}
      </div>
    </div>
  );
}
