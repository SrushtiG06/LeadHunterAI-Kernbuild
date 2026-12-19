import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLeads } from '../context/LeadsContext';
import { discoverLeads } from '../lib/api';
import Button from './Button';

const STAGES = ['Searching for companies', 'Filtering duplicates', 'Scoring matches', 'Saving leads'];
const NODES = [[18, 30], [42, 62], [70, 24], [84, 70], [30, 78], [58, 40], [12, 58], [76, 48]];
const field = 'w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm outline-none transition placeholder:text-champagne/40 focus:border-burnt-light focus:ring-4 focus:ring-burnt/20';

export default function DiscoveryOverlay({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'form' | 'running'>('form');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [limit, setLimit] = useState(5);
  const [p, setP] = useState(0);
  const [error, setError] = useState('');
  const cancelled = useRef(false);
  const navigate = useNavigate();
  const { offline, refresh, notify } = useLeads();

  // Progress creeps toward 90% while the search runs, then jumps to 100% when it finishes.
  useEffect(() => {
    if (step !== 'running') return;
    const t = window.setInterval(() => setP((v) => (v < 90 ? v + Math.max(0.4, (90 - v) * 0.04) : v)), 200);
    return () => window.clearInterval(t);
  }, [step]);

  const start = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setP(0); setStep('running'); cancelled.current = false;
    try {
      const count = (await discoverLeads(industry.trim(), location.trim(), limit)).length;
      await refresh();
      if (cancelled.current) return;
      setP(100);
      window.setTimeout(() => {
        if (cancelled.current) return;
        onClose();
        notify(count ? `Found ${count} new lead${count === 1 ? '' : 's'}` : 'No new companies found. Try a different search');
        navigate('/leads');
      }, 700);
    } catch (err) {
      if (cancelled.current) return;
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStep('form');
    }
  };
  const cancel = () => { cancelled.current = true; onClose(); };

  const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(p / 25))];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-smoke-dark/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-label="Find leads" className="w-full max-w-md animate-rise rounded-2xl border border-white/15 bg-smoke/70 p-6 shadow-2xl backdrop-blur-2xl">
        <h2 className="text-lg font-semibold">Find leads</h2>
        {step === 'form' ? (
          <form onSubmit={start} className="mt-3 space-y-3">
            <p className="text-sm text-champagne/60">Find and score businesses quickly. Details are taken from search results; research websites separately for deeper company information.</p>
            <input required minLength={2} placeholder="Industry, e.g. dental clinics" className={field} value={industry} onChange={(e) => setIndustry(e.target.value)} />
            <input required minLength={2} placeholder="City, e.g. Pune" className={field} value={location} onChange={(e) => setLocation(e.target.value)} />
            <label className="flex items-center justify-between text-sm text-champagne/70">How many (1–10)
              <input type="number" min={1} max={10} className={`${field} w-20 text-right`} value={limit} onChange={(e) => setLimit(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />
            </label>
            {offline && <p className="text-xs text-champagne/50">Connect to the backend to search and save real companies.</p>}
            {error && <p role="alert" className="text-sm text-burnt-light">{error}</p>}
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={cancel}>Cancel</Button><Button type="submit" disabled={offline}>Start search</Button></div>
          </form>
        ) : (
          <>
            <p key={stage} className="mt-1 animate-rise text-sm text-champagne/60">{p < 100 ? `${stage}…` : 'Done'}</p>
            <div className="relative mt-4 h-44 overflow-hidden rounded-xl border border-white/10 bg-smoke-dark/80">
              <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(rgba(250,240,220,.5) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                {NODES.slice(1).map(([x, y], i) => p > (i + 1) * 11 && (
                  <line key={i} x1={NODES[i][0]} y1={NODES[i][1]} x2={x} y2={y} stroke="rgba(233,211,166,.5)" strokeWidth=".4" vectorEffect="non-scaling-stroke" />
                ))}
              </svg>
              {NODES.map(([x, y], i) => p > i * 11 && (
                <span key={i} className="absolute -ml-1.5 -mt-1.5 h-3 w-3 animate-pop" style={{ left: `${x}%`, top: `${y}%` }}>
                  <span className="absolute inset-0 animate-ping rounded-full bg-champagne/60" />
                  <span className="absolute inset-0.5 rounded-full bg-champagne-light" />
                </span>
              ))}
              <div className="absolute inset-x-0 top-0 h-1/4 animate-scan bg-gradient-to-b from-transparent via-champagne/30 to-transparent" />
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-burnt to-champagne transition-[width] duration-200" style={{ width: `${p}%` }} />
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="tabular-nums text-champagne/60">{Math.round(p)}%</span>
              <Button variant="ghost" onClick={cancel}>Cancel</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
