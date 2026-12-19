import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Sparkles, X } from 'lucide-react';
import Button from './Button';
import { useLeads } from '../context/LeadsContext';
import { researchWebsite } from '../lib/api';

const empty = {
  companyName: '', website: '', industry: '', location: '', size: '', summary: '',
  founderName: '', founderRole: '', contactEmail: '', opportunities: '',
};
type FormState = typeof empty;
type Field = keyof FormState;

const inputClass = 'w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm outline-none transition placeholder:text-champagne/40 focus:border-burnt-light focus:ring-4 focus:ring-burnt/20';
const SIZES = ['1–10', '11–50', '51–200', '201–500', '500+'];
const RESEARCH_FIELDS: Field[] = ['companyName', 'industry', 'location', 'summary', 'founderName', 'founderRole', 'contactEmail', 'opportunities'];

export default function AddLeadModal({ onClose }: { onClose: () => void }) {
  const { addLead, offline } = useLeads();
  const [f, setF] = useState<FormState>(empty);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const researchValues = useRef<Partial<Record<Field, string>>>({});

  const bind = (k: Field) => ({
    value: f[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      if (researchValues.current[k] === f[k]) delete researchValues.current[k];
      setF((p) => ({ ...p, [k]: e.target.value }));
    },
  });

  const research = async () => {
    const website = f.website.trim();
    if (website.length < 3) { setError('Enter a website address to research'); return; }
    setBusy(true); setError(''); setNote('');
    try {
      const r = await researchWebsite(website);
      setF((p) => {
        const next = { ...p, website: r.website };
        const researched: Record<Field, string> = {
          ...empty,
          companyName: r.companyName,
          industry: r.industry,
          location: r.location,
          summary: r.summary,
          founderName: r.founderName,
          founderRole: r.founderRole,
          contactEmail: r.contactEmail,
          opportunities: r.opportunities.join(', '),
        };
        for (const field of RESEARCH_FIELDS) {
          if (!p[field] || researchValues.current[field] === p[field]) {
            next[field] = researched[field];
            if (researched[field]) researchValues.current[field] = researched[field];
            else delete researchValues.current[field];
          }
        }
        return next;
      });
      setNote(r.source === 'ai' ? 'AI research complete. Review the details before saving.' : 'Website scan complete. Fill in any missing details before saving.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Research failed');
    } finally { setBusy(false); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await addLead({ ...f, opportunities: f.opportunities.split(',').map((s) => s.trim()).filter(Boolean) });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the lead');
      setBusy(false);
    }
  };

  const label = 'mb-1 block text-xs text-champagne/60';
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-smoke-dark/60 p-4 backdrop-blur-sm">
      <form onSubmit={submit} role="dialog" aria-label="Add lead"
        className="w-full max-w-2xl animate-rise space-y-4 rounded-2xl border border-white/15 bg-smoke/80 p-6 shadow-2xl backdrop-blur-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add lead</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        <div>
          <label className={label} htmlFor="al-web">Website</label>
          <div className="flex gap-2">
            <input id="al-web" required placeholder="example.com" className={inputClass} {...bind('website')} />
            <Button type="button" variant="primary" onClick={research} disabled={busy || offline || f.website.trim().length < 3}
              title={offline ? 'Start the backend to use AI research' : undefined}>
              <Sparkles size={16} className={busy ? 'animate-spin' : ''} />{busy ? 'Researching…' : 'Research website'}
            </Button>
          </div>
          {note && <p role="status" className="mt-1 text-xs text-champagne/70">{note}</p>}
          {offline && <p className="mt-1 text-xs text-champagne/50">Research and saving require the backend to be running.</p>}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="al-name">Company name</label><input id="al-name" required className={inputClass} {...bind('companyName')} /></div>
          <div><label className={label} htmlFor="al-ind">Industry</label><input id="al-ind" required className={inputClass} {...bind('industry')} /></div>
          <div><label className={label} htmlFor="al-loc">Location</label><input id="al-loc" required className={inputClass} {...bind('location')} /></div>
          <div><label className={label} htmlFor="al-size">Company size</label>
            <select id="al-size" required className={inputClass} {...bind('size')}><option value="" disabled>Select company size</option>{SIZES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label className={label} htmlFor="al-fn">Founder / decision-maker</label><input id="al-fn" className={inputClass} {...bind('founderName')} /></div>
          <div><label className={label} htmlFor="al-fr">Role</label><input id="al-fr" className={inputClass} {...bind('founderRole')} /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="al-em">Contact email</label><input id="al-em" type="email" className={inputClass} {...bind('contactEmail')} /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="al-sum">Summary</label><textarea id="al-sum" rows={3} className={inputClass} {...bind('summary')} /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="al-opp">Opportunities (comma separated)</label><input id="al-opp" className={inputClass} {...bind('opportunities')} /></div>
        </div>

        {error && <p role="alert" className="text-sm text-burnt-light">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || offline}>Save lead</Button>
        </div>
      </form>
    </div>
  );
}
