import { Link } from 'react-router-dom';
import { Users, Flame, Send, Trophy } from 'lucide-react';
import StatCard from '../components/StatCard';
import GlassCard from '../components/GlassCard';
import ScoreBadge from '../components/ScoreBadge';
import { useLeads } from '../context/LeadsContext';
import { LEAD_STATUSES } from '../types';

export default function Dashboard() {
  const { leads, emails, loading } = useLeads();
  const hot = leads.filter((l) => l.score >= 80).length;
  const won = leads.filter((l) => l.status === 'Won').length;
  const closed = leads.filter((l) => l.status === 'Won' || l.status === 'Lost').length;
  const recent = [...leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total leads" value={leads.length} note="Across all industries" icon={Users} loading={loading} />
        <StatCard label="Hot leads" value={hot} note="Score 80 or above" icon={Flame} highlight delay={80} loading={loading} />
        <StatCard label="Emails sent" value={emails.filter((e) => e.sent).length} note="Marked as sent" icon={Send} delay={160} loading={loading} />
        <StatCard label="Win rate" value={closed ? Math.round((won / closed) * 100) : 0} suffix="%" note="Of closed leads" icon={Trophy} delay={240} loading={loading} />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="animate-rise p-5 lg:col-span-2" style={{ animationDelay: '300ms' }}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Recent leads</h2>
            <Link to="/leads" className="text-sm text-burnt hover:underline">View all</Link>
          </div>
          <ul className="divide-y divide-white/10">
            {recent.length === 0 && <li className="py-6 text-center text-sm text-champagne/60">{loading ? 'Loading leads…' : 'No leads yet. Add one or search for companies to get started.'}</li>}
            {recent.map((l, i) => (
              <li key={l.id} className="animate-rise" style={{ animationDelay: `${380 + i * 60}ms` }}>
                <Link to={`/leads/${l.id}`} className="group flex items-center gap-4 rounded-xl px-2 py-3 transition-all hover:translate-x-1 hover:bg-white/[0.08]">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-champagne/15 font-semibold text-burnt transition-colors group-hover:bg-burnt group-hover:text-champagne-light">{l.companyName[0]}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{l.companyName}</p>
                    <p className="truncate text-xs text-champagne/60">{l.industry} · {l.location}</p>
                  </div>
                  <span className="hidden text-xs text-champagne/60 sm:block">{l.status}</span>
                  <ScoreBadge score={l.score} />
                </Link>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="animate-rise p-5" style={{ animationDelay: '360ms' }}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Pipeline</h2>
            <Link to="/crm" className="text-sm text-burnt hover:underline">Open board</Link>
          </div>
          <div className="space-y-3">
            {LEAD_STATUSES.map((s, i) => {
              const n = leads.filter((l) => l.status === s).length;
              return (
                <Link to="/crm" key={s} className="group block">
                  <div className="mb-1 flex justify-between text-sm"><span className="group-hover:text-burnt">{s}</span><span className="tabular-nums text-champagne/60">{n}</span></div>
                  <div className="h-2 rounded-full bg-white/[0.12]">
                    <div className="h-2 origin-left animate-grow rounded-full bg-gradient-to-r from-champagne to-burnt transition-[width] duration-500"
                      style={{ width: `${leads.length ? (n / leads.length) * 100 : 0}%`, animationDelay: `${450 + i * 90}ms` }} />
                  </div>
                </Link>
              );
            })}
          </div>
        </GlassCard>
      </section>
    </div>
  );
}
