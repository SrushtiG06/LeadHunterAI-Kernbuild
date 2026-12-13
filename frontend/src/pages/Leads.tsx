import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDownUp } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import ScoreBadge from '../components/ScoreBadge';
import { useLeads } from '../context/LeadsContext';
import { LEAD_STATUSES, type LeadStatus } from '../types';

const PAGE_SIZE = 10;

export default function Leads() {
  const { leads: all } = useLeads();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const [status, setStatus] = useState<LeadStatus | 'All'>('All');
  const [desc, setDesc] = useState(true);
  const leads = useMemo(() => all
    .filter((l) => (status === 'All' || l.status === status) &&
      `${l.companyName} ${l.industry} ${l.location}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (desc ? b.score - a.score : a.score - b.score)), [all, q, status, desc]);

  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(leads.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const view = leads.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  return (
    <GlassCard className="p-5">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row">
        <input value={q} onChange={(e) => {
          const next = new URLSearchParams(searchParams);
          if (e.target.value) next.set('q', e.target.value);
          else next.delete('q');
          setSearchParams(next, { replace: true });
          setPage(0);
        }} placeholder="Search by name, industry or city"
          className="flex-1 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm outline-none transition focus:border-burnt focus:ring-4 focus:ring-burnt/10" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {(['All', ...LEAD_STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1 text-sm transition-all ${status === s ? 'scale-105 bg-burnt text-champagne-light shadow' : 'bg-white/[0.08] hover:bg-white/20'}`}>{s}</button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-champagne/60"><tr>
            <th className="p-2">Company</th><th className="p-2">Industry</th><th className="p-2">Location</th><th className="p-2">Status</th>
            <th className="p-2"><button onClick={() => setDesc(!desc)} className="flex items-center gap-1 hover:text-burnt">Score <ArrowDownUp size={14} className={`transition-transform ${desc ? '' : 'rotate-180'}`} /></button></th>
          </tr></thead>
          <tbody>
            {view.map((l, i) => (
              <tr key={`${l.id}-${status}-${desc}`} onClick={() => navigate(`/leads/${l.id}`)}
                className="animate-rise cursor-pointer border-t border-white/15 transition-colors hover:bg-white/[0.08]" style={{ animationDelay: `${i * 40}ms` }}>
                <td className="p-2 font-medium">{l.companyName}</td>
                <td className="p-2">{l.industry}</td><td className="p-2">{l.location}</td><td className="p-2">{l.status}</td>
                <td className="p-2"><ScoreBadge score={l.score} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {leads.length === 0 && <p className="p-6 text-center text-sm text-champagne/60">No leads match. Clear the search or pick another status.</p>}
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-champagne/60">Page {current + 1} of {pages} · {leads.length} leads</span>
          <div className="flex gap-2">
            <button disabled={current === 0} onClick={() => setPage(current - 1)} className="rounded-xl bg-white/[0.08] px-3 py-1 transition hover:bg-white/[0.14] disabled:opacity-40">Previous</button>
            <button disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="rounded-xl bg-white/[0.08] px-3 py-1 transition hover:bg-white/[0.14] disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
