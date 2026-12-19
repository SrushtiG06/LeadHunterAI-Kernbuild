import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Mail } from 'lucide-react';
import Button from '../components/Button';
import GlassCard from '../components/GlassCard';
import SendEmailConfirmModal from '../components/SendEmailConfirmModal';
import { useLeads } from '../context/LeadsContext';
import type { Email } from '../types';

const emailField = 'w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm outline-none transition focus:border-burnt-light focus:ring-4 focus:ring-burnt/20';

function EmailCard({ email }: { email: Email }) {
  const { leads, patchEmail, sendEmail, removeEmail, notify } = useLeads();
  const [subject, setSubject] = useState(email.subject);
  const [body, setBody] = useState(email.body);
  const [sendConfirmationOpen, setSendConfirmationOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const dirty = subject !== email.subject || body !== email.body;
  const recipient = leads.find((lead) => lead.id === email.leadId)?.contactEmail ?? '';

  const run = async (job: () => Promise<void>, done: string) => {
    try { await job(); notify(done); } catch (e) { notify(e instanceof Error ? e.message : 'Something went wrong'); }
  };
  const copy = () => navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`).then(() => notify('Email copied')).catch(() => notify('Copying is blocked in this window'));
  const send = async () => {
    if (!recipient || email.sent || sending) return;
    setSending(true);
    try {
      if (dirty) await patchEmail(email.id, { subject, body });
      await sendEmail(email.id);
      setSendConfirmationOpen(false);
      const message = `Email sent to ${recipient}. Lead moved to Contacted.`;
      notify(message);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not send this email';
      notify(message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <GlassCard className="space-y-3 p-5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <Link to={`/leads/${email.leadId}`} className="font-medium hover:underline">{email.companyName}</Link>
        <div className="flex items-center gap-3 text-xs text-champagne/60">
          <span>{new Date(email.createdAt).toLocaleDateString()}</span>
          <span className={`rounded-full px-2 py-0.5 ${email.sent ? 'bg-burnt text-champagne-light' : 'bg-white/10'}`}>{email.sent ? 'Sent' : 'Draft'}</span>
        </div>
      </div>
      <input aria-label="Subject" className={emailField} value={subject} onChange={(e) => setSubject(e.target.value)} />
      <textarea aria-label="Email body" rows={8} className={emailField} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={!dirty} onClick={() => run(() => patchEmail(email.id, { subject, body }), 'Changes saved')}>Save changes</Button>
        <Button variant="ghost" onClick={copy}><Copy size={16} />Copy</Button>
        {!email.sent && <Button variant="ghost" disabled={!recipient} title={recipient ? `Send to ${recipient}` : 'Add a contact email to this lead first'}
          onClick={() => setSendConfirmationOpen(true)}>Send email</Button>}
        <Button variant="ghost" className="ml-auto" onClick={() => run(() => removeEmail(email.id), 'Email deleted')}>Delete</Button>
      </div>
      {sendConfirmationOpen && <SendEmailConfirmModal
        companyName={email.companyName}
        recipient={recipient}
        sending={sending}
        onCancel={() => setSendConfirmationOpen(false)}
        onConfirm={() => void send()}
      />}
    </GlassCard>
  );
}

export default function Emails() {
  const { emails, emailsLoading } = useLeads();
  if (emails.length === 0) {
    return (
      <GlassCard interactive={false} className="flex flex-col items-center gap-2 p-10 text-center">
        <Mail size={28} className="text-champagne/60" />
        <p className="font-medium">{emailsLoading ? 'Loading emails…' : 'No emails yet'}</p>
        <p className="text-sm text-champagne/60">Open a lead and click Generate email. It will be saved here.</p>
      </GlassCard>
    );
  }
  return <div className="grid gap-4 lg:grid-cols-2">{emails.map((e) => <EmailCard key={e.id} email={e} />)}</div>;
}
