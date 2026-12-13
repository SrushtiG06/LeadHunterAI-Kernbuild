import { useEffect, useState } from 'react';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import { useLeads } from '../context/LeadsContext';
import { getScoring, rescoreAll, saveScoring } from '../lib/api';
import { DEFAULT_WEIGHTS, WEIGHT_LABELS } from '../lib/scoring';

export default function Settings() {
  const { offline, notify, refresh } = useLeads();
  const [w, setW] = useState<Record<string, number>>(DEFAULT_WEIGHTS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!offline) getScoring().then(setW).catch(() => notify('Could not load scoring rules'));
  }, [offline]);

  const total = Object.values(w).reduce((a, b) => a + b, 0);
  const run = async (job: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try { await job(); notify(done); } catch (e) { notify(e instanceof Error ? e.message : 'Something went wrong'); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <GlassCard className="space-y-4 p-6">
        <div>
          <h2 className="font-semibold">Lead scoring rules</h2>
          <p className="text-sm text-champagne/60">The most points each factor can add to a lead's score. They must total 100.</p>
        </div>
        {Object.keys(WEIGHT_LABELS).map((k) => (
          <label key={k} className="flex items-center justify-between gap-4 text-sm">
            {WEIGHT_LABELS[k]}
            <input type="number" min={0} max={100} value={w[k] ?? 0} disabled={offline}
              onChange={(e) => setW((p) => ({ ...p, [k]: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }))}
              className="w-20 rounded-xl border border-white/15 bg-white/[0.08] px-2 py-1 text-right outline-none focus:border-burnt-light disabled:opacity-50" />
          </label>
        ))}
        <p className={`text-sm tabular-nums ${total === 100 ? 'text-champagne/70' : 'text-burnt-light'}`}>Total: {total} / 100</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || offline || total !== 100} onClick={() => run(() => saveScoring(w), 'Scoring rules saved')}>Save rules</Button>
          <Button variant="ghost" disabled={busy || offline} onClick={() => run(async () => { await rescoreAll(); await refresh(); }, 'All leads re-scored')}>Re-score all leads</Button>
        </div>
        {offline && <p className="text-xs text-champagne/50">Start the backend to change scoring rules.</p>}
      </GlassCard>
      <GlassCard className="space-y-2 p-6">
        <h2 className="font-semibold">API keys</h2>
        <p className="text-sm text-champagne/60">Keys stay on the server and are never sent to the browser. Set <code>OPENAI_API_KEY</code> (AI research and emails), <code>SERPER_API_KEY</code> (lead discovery) and <code>FIREBASE_PROJECT_ID</code> (login) in <code>backend/.env</code>.</p>
      </GlassCard>
    </div>
  );
}
