import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDownUp, Trash2 } from 'lucide-react';
import Button from '../components/Button';
import GlassCard from '../components/GlassCard';
import ScoreBadge from '../components/ScoreBadge';
import { useLeads } from '../context/LeadsContext';
import { LEAD_STATUSES, type LeadStatus } from '../types';

const PAGE_SIZE = 10;

function matchesQuery(lead: { companyName: string; industry: string; location: string }, query: string) {
  return `${lead.companyName} ${lead.industry} ${lead.location}`.toLowerCase().includes(query);
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query) return text;

  const lowerText = text.toLowerCase();
  const parts: ReactNode[] = [];
  let start = 0;
  let index = lowerText.indexOf(query, start);
  while (index !== -1) {
    if (index > start) parts.push(text.slice(start, index));
    parts.push(
      <mark key={index} className="rounded bg-burnt/35 px-0.5 text-champagne-light ring-1 ring-burnt/40">
        {text.slice(index, index + query.length)}
      </mark>,
    );
    start = index + query.length;
    index = lowerText.indexOf(query, start);
  }
  if (start === 0) return text;
  parts.push(text.slice(start));
  return <>{parts}</>;
}

export default function Leads() {
  const { leads: all, loading, offline, removeLeads, notify } = useLeads();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const normalizedQuery = q.trim().toLowerCase();
  const [status, setStatus] = useState<LeadStatus | 'All'>('All');
  const [desc, setDesc] = useState(true);
  const [page, setPage] = useState(0);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    setPage(0);
    setSelectedIds(new Set());
  }, [normalizedQuery, status]);
  const leads = useMemo(() => all
    .filter((l) => status === 'All' || l.status === status)
    .sort((a, b) => {
      const aMatches = matchesQuery(a, normalizedQuery);
      const bMatches = matchesQuery(b, normalizedQuery);
      if (aMatches !== bMatches) return aMatches ? -1 : 1;
      return desc ? b.score - a.score : a.score - b.score;
    }), [all, normalizedQuery, status, desc]);
  const matchingCount = normalizedQuery
    ? leads.filter((lead) => matchesQuery(lead, normalizedQuery)).length
    : 0;
  const pages = Math.max(1, Math.ceil(leads.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const view = leads.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const allSelected = leads.length > 0 && leads.every((lead) => selectedIds.has(lead.id));

  const toggleSelected = (id: string) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const deleteSelected = async () => {
    const ids = [...selectedIds];
    if (!ids.length || !window.confirm(`Permanently delete ${ids.length} selected lead${ids.length === 1 ? '' : 's'} and their saved emails?`)) return;
    try {
      const deleted = await removeLeads(ids);
      notify(`${deleted} lead${deleted === 1 ? '' : 's'} deleted`);
      setSelectedIds(new Set());
      setSelecting(false);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not delete the selected leads');
    }
  };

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
        <Button type="button" variant="ghost" disabled={offline || leads.length === 0}
          title={offline ? 'Connect to the backend to delete leads' : undefined}
          onClick={() => { setSelecting((value) => !value); setSelectedIds(new Set()); }}>
          <Trash2 size={16} />{selecting ? 'Cancel selection' : 'Clear leads'}
        </Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {(['All', ...LEAD_STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1 text-sm transition-all ${status === s ? 'scale-105 bg-burnt text-champagne-light shadow' : 'bg-white/[0.08] hover:bg-white/20'}`}>{s}</button>
        ))}
      </div>
      {selecting && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-burnt" checked={allSelected}
              onChange={() => setSelectedIds(allSelected ? new Set() : new Set(leads.map((lead) => lead.id)))} />
            Select all {leads.length} leads
          </label>
          <span className="text-champagne/60">{selectedIds.size} selected</span>
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="ghost" onClick={() => { setSelecting(false); setSelectedIds(new Set()); }}>Cancel</Button>
            <Button type="button" disabled={offline || selectedIds.size === 0} onClick={deleteSelected}>
              <Trash2 size={16} />Delete selected
            </Button>
          </div>
        </div>
      )}
      {normalizedQuery && (
        <p className="mb-3 text-xs text-champagne/60" role="status">
          {matchingCount
            ? `${matchingCount} matching lead${matchingCount === 1 ? '' : 's'} shown first; other leads follow.`
            : `No leads match “${q}”; showing all leads.`}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-champagne/60"><tr>
            {selecting && <th className="p-2"><span className="sr-only">Select</span></th>}
            <th className="p-2">Company</th><th className="p-2">Industry</th><th className="p-2">Location</th><th className="p-2">Status</th>
            <th className="p-2"><button onClick={() => setDesc(!desc)} className="flex items-center gap-1 hover:text-burnt">Score <ArrowDownUp size={14} className={`transition-transform ${desc ? '' : 'rotate-180'}`} /></button></th>
          </tr></thead>
          <tbody>
            {view.map((l, i) => (
              <tr key={`${l.id}-${status}-${desc}`} onClick={() => { if (!selecting) navigate(`/leads/${l.id}`); }}
                className={`animate-rise cursor-pointer border-t border-white/15 transition-colors hover:bg-white/[0.08] ${selectedIds.has(l.id) ? 'bg-burnt/15' : ''}`} style={{ animationDelay: `${i * 40}ms` }}>
                {selecting && <td className="p-2"><input type="checkbox" aria-label={`Select ${l.companyName}`}
                  className="h-4 w-4 accent-burnt" checked={selectedIds.has(l.id)}
                  onClick={(event) => event.stopPropagation()} onChange={() => toggleSelected(l.id)} /></td>}
                <td className="p-2 font-medium"><HighlightedText text={l.companyName} query={normalizedQuery} /></td>
                <td className="p-2"><HighlightedText text={l.industry} query={normalizedQuery} /></td>
                <td className="p-2"><HighlightedText text={l.location} query={normalizedQuery} /></td>
                <td className="p-2">{l.status}</td>
                <td className="p-2"><ScoreBadge score={l.score} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {leads.length === 0 && <p className="p-6 text-center text-sm text-champagne/60">
          {loading ? 'Loading leads…' : all.length === 0 ? 'No leads yet. Add one or search for companies to get started.' : `No leads with status ${status}.`}
        </p>}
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
