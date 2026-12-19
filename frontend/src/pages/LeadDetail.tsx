import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Copy, Sparkles } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import SendEmailConfirmModal from '../components/SendEmailConfirmModal';
import { useLeads } from '../context/LeadsContext';
import { generateEmailFor, getLeadScore, updateEmail } from '../lib/api';
import { scoreParts, type ScorePart } from '../lib/scoring';
import { useCountUp } from '../hooks/useCountUp';
import { LEAD_STATUSES, type Email, type LeadStatus } from '../types';

export default function LeadDetail() {
  const { id } = useParams();
  const { leads, emails, loading, moveLead, notify, offline, addEmail, sendEmail } = useLeads();
  const lead = leads.find((l) => l.id === id);
  const score = useCountUp(lead?.score ?? 0, 1200);
  const [draft, setDraft] = useState('');
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendConfirmationOpen, setSendConfirmationOpen] = useState(false);
  const [draftEmailId, setDraftEmailId] = useState<string | null>(null);
  const [parts, setParts] = useState<ScorePart[]>([]);
  const emailSent = emails.some((email) => email.id === draftEmailId && email.sent);

  useEffect(() => {
    if (!lead) return;
    if (offline) { setParts(scoreParts(lead)); return; }
    getLeadScore(lead.id).then(setParts).catch(() => setParts(scoreParts(lead)));
  }, [lead?.id, lead?.score, offline]);

  if (!lead) return <GlassCard className="p-6">{loading ? 'Loading lead…' : <>Lead not found. <Link to="/leads" className="text-burnt underline">Back to leads</Link></>}</GlassCard>;

  const generate = async () => {
    if (offline || generating) return;
    setGenerating(true);
    try {
      const saved: Email = await generateEmailFor(lead.id);
      addEmail(saved);
      setDraftEmailId(saved.id);
      notify(draft ? 'Email draft replaced' : 'Email draft saved');
      setDraft(`Subject: ${saved.subject}\n\n${saved.body}`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not generate the email');
    } finally {
      setGenerating(false);
    }
  };

  const sendDraft = async () => {
    if (!draftEmailId || !lead.contactEmail || sending || generating || offline) return;
    const separator = draft.indexOf('\n\n');
    if (separator < 0) { notify('Add a subject and email body before sending'); return; }
    const subject = draft.slice(0, separator).replace(/^Subject:\s*/, '').trim();
    const body = draft.slice(separator + 2).trim();
    if (!subject || !body) { notify('Add a subject and email body before sending'); return; }
    setSending(true);
    try {
      await updateEmail(draftEmailId, { subject, body });
      await sendEmail(draftEmailId);
      setSendConfirmationOpen(false);
      const message = `Email sent to ${lead.contactEmail}. Lead moved to Contacted.`;
      notify(message);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not send this email';
      notify(message, 'error');
    } finally {
      setSending(false);
    }
  };

  const r = 52, c = 2 * Math.PI * r;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <GlassCard className="space-y-4 p-6 lg:col-span-2">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-2xl font-semibold">{lead.companyName}</h2>
        </div>
        <p className="text-sm text-champagne/60">{lead.industry} · {lead.location} · {lead.size} employees · {lead.website}</p>
        <p>{lead.summary}</p>
        <div>
          <h3 className="mb-2 font-semibold">Opportunities</h3>
          <div className="flex flex-wrap gap-2">{lead.opportunities.map((o, i) => <span key={o} className="animate-pop rounded-lg bg-champagne/15 px-3 py-1 text-sm" style={{ animationDelay: `${i * 100}ms` }}>{o}</span>)}</div>
        </div>
        <div>
          <h3 className="mb-2 font-semibold">Status</h3>
          <div className="flex flex-wrap gap-2">
            {LEAD_STATUSES.map((s: LeadStatus) => (
              <button key={s} onClick={() => moveLead(lead.id, s)}
                className={`rounded-full px-3 py-1 text-sm transition-all ${lead.status === s ? 'bg-burnt text-champagne-light shadow' : 'bg-white/[0.08] hover:bg-white/20'}`}>{s}</button>
            ))}
          </div>
        </div>
        <div className="border-t border-white/15 pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Outreach email</h3>
            <div className="flex gap-2">
              {draft && <Button variant="ghost" onClick={() => { navigator.clipboard.writeText(draft); notify('Email copied'); }}><Copy size={16} />Copy</Button>}
              {draft && !emailSent && <Button variant="ghost" onClick={() => setSendConfirmationOpen(true)} disabled={sending || generating || offline || !lead.contactEmail} title={!lead.contactEmail ? 'Add a valid contact email before sending' : undefined}>Send email</Button>}
              <Button onClick={generate} disabled={generating || sending || offline} title={offline ? 'Connect to the backend to generate an email' : undefined}><Sparkles size={16} className={generating ? 'animate-spin' : ''} />{generating ? 'Generating…' : draft ? 'Regenerate' : 'Generate email'}</Button>
            </div>
          </div>
          {draft ? (
            <div className="relative">
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={9}
                className="w-full rounded-xl border border-white/15 bg-white/[0.08] p-3 text-sm outline-none focus:border-burnt" />
            </div>
          ) : <p className="text-sm text-champagne/60">Generate a personalised email from this company’s research.</p>}
        </div>
      </GlassCard>

      <div className="space-y-6">
        <GlassCard className="flex flex-col items-center p-6">
          <h3 className="self-start font-semibold">Lead score</h3>
          <svg viewBox="0 0 120 120" className="my-2 h-36 w-36 -rotate-90">
            <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(233,211,166,.35)" strokeWidth="10" />
            <circle cx="60" cy="60" r={r} fill="none" stroke="#E58A3D" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
          </svg>
          <p className="-mt-24 mb-14 text-3xl font-semibold tabular-nums">{score}</p>
          <ul className="w-full space-y-3">
            {parts.map((p) => (
              <li key={p.key}>
                <div className="mb-1 flex justify-between text-xs"><span className="text-champagne/70">{p.label}</span><span className="tabular-nums">{p.points}/{p.max}</span></div>
                <div className="h-1.5 rounded-full bg-white/10"><div className="h-1.5 origin-left animate-grow rounded-full bg-gradient-to-r from-champagne to-burnt" style={{ width: `${p.max ? (p.points / p.max) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </GlassCard>
        <GlassCard dark interactive className="space-y-2 p-6">
          <h3 className="font-semibold text-champagne">Decision-maker</h3>
          <p className="text-lg">{lead.founderName}</p><p className="text-sm text-champagne-light/70">{lead.founderRole}</p>
          <p className="text-sm">{lead.contactEmail}</p>
        </GlassCard>
      </div>
      {sendConfirmationOpen && <SendEmailConfirmModal
        companyName={lead.companyName}
        recipient={lead.contactEmail}
        sending={sending}
        onCancel={() => setSendConfirmationOpen(false)}
        onConfirm={() => void sendDraft()}
      />}
    </div>
  );
}