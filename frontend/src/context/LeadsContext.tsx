import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Button from '../components/Button';
import GlassCard from '../components/GlassCard';
import { ApiError, createLead, deleteEmail, deleteLeads, getEmails, getLeads, sendEmail as sendSavedEmail, updateEmail, updateLeadStatus, type NewLead } from '../lib/api';
import { friendlyAuthError, useAuth } from './AuthContext';
import type { Email, Lead, LeadStatus } from '../types';

type ToastKind = 'success' | 'error';

interface LeadsCtx {
  leads: Lead[];
  emails: Email[];
  loading: boolean;
  emailsLoading: boolean;
  offline: boolean;
  refresh: () => Promise<void>;
  moveLead: (id: string, status: LeadStatus) => void;
  addLead: (data: NewLead) => Promise<void>;
  removeLeads: (ids: string[]) => Promise<number>;
  addEmail: (email: Email) => void;
  sendEmail: (id: string) => Promise<void>;
  patchEmail: (id: string, patch: Partial<Pick<Email, 'subject' | 'body'>>) => Promise<void>;
  removeEmail: (id: string) => Promise<void>;
  toast: { message: string; kind: ToastKind } | null;
  notify: (msg: string, kind?: ToastKind) => void;
}

const Ctx = createContext<LeadsCtx | null>(null);

export function LeadsProvider({ children }: { children: ReactNode }) {
  const { user, logout, resendVerification } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [emailsLoading, setEmailsLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [denied, setDenied] = useState<string | null>(null);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [toast, setToast] = useState<{ message: string; kind: ToastKind } | null>(null);
  const notify = (msg: string, kind: ToastKind = 'success') => {
    setToast({ message: msg, kind });
    window.setTimeout(() => setToast(null), kind === 'error' ? 5000 : 2600);
  };
  const handleResendVerification = async () => {
    setResendingVerification(true);
    setVerificationMessage(null);
    try {
      await resendVerification();
      setVerificationMessage('Verification email sent. Open its link, then sign out and sign in again.');
    } catch (err) {
      setVerificationMessage(friendlyAuthError(err));
    } finally {
      setResendingVerification(false);
    }
  };

  // Never substitute demo records when the API is unavailable.
  useEffect(() => {
    let alive = true;
    const handleLoadError = (err: unknown) => {
        if (!alive) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) { setDenied(err.message); return; }
        setOffline(true);
        notify('Backend unavailable: connect to the API to manage leads');
    };
    getLeads()
      .then((loadedLeads) => { if (alive) setLeads(loadedLeads); })
      .catch(handleLoadError)
      .finally(() => { if (alive) setLoading(false); });
    getEmails()
      .then((loadedEmails) => { if (alive) setEmails(loadedEmails); })
      .catch(handleLoadError)
      .finally(() => { if (alive) setEmailsLoading(false); });
    return () => { alive = false; };
  }, []);

  const refresh = async () => { setLeads(await getLeads()); };

  const moveLead = (id: string, status: LeadStatus) => {
    const lead = leads.find((l) => l.id === id);
    if (!lead || lead.status === status) return;
    if (offline) { notify('Cannot update leads while the backend is offline'); return; }
    const previous = lead.status;
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    notify(`${lead.companyName} moved to ${status}`);
    updateLeadStatus(id, status).catch(() => {
      setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status: previous } : l)));
      notify('Could not save the change');
    });
  };

  const addLead = async (data: NewLead) => {
    if (offline) throw new Error('Cannot save a lead while the backend is offline');
    const created = await createLead(data);
    setLeads((prev) => [created, ...prev]);
    notify(`${created.companyName} added`);
  };

  const removeLeads = async (ids: string[]) => {
    if (offline) throw new Error('Cannot delete leads while the backend is offline');
    const result = await deleteLeads(ids);
    const removed = new Set(ids);
    setLeads((prev) => prev.filter((lead) => !removed.has(lead.id)));
    setEmails((prev) => prev.filter((email) => !removed.has(email.leadId)));
    return result.deleted;
  };

  const addEmail = (email: Email) => setEmails((prev) => [email, ...prev.filter((item) => item.id !== email.id)]);
  const sendEmail: LeadsCtx['sendEmail'] = async (id) => {
    if (offline) throw new Error('Cannot send emails while the backend is offline');
    const sent = await sendSavedEmail(id);
    setEmails((prev) => prev.map((item) => item.id === id ? sent : item));
    setLeads((prev) => prev.map((lead) => lead.id === sent.leadId ? { ...lead, status: 'Contacted' } : lead));
  };
  const patchEmail: LeadsCtx['patchEmail'] = async (id, patch) => {
    if (offline) throw new Error('Cannot update emails while the backend is offline');
    const next = await updateEmail(id, patch);
    setEmails((prev) => prev.map((e) => (e.id === id ? next : e)));
  };
  const removeEmail = async (id: string) => {
    if (offline) throw new Error('Cannot delete emails while the backend is offline');
    await deleteEmail(id);
    setEmails((prev) => prev.filter((e) => e.id !== id));
  };

  if (denied) {
    return (
      <div className="grid min-h-screen place-items-center p-4">
        <GlassCard interactive={false} className="max-w-md space-y-3 p-6">
          <h1 className="font-semibold">Can't open the workspace</h1>
          <p className="text-sm text-champagne/70">{denied}</p>
          {denied.toLowerCase().includes('access list') && user?.email && (
            <p className="text-sm text-champagne/70">
              Signed in as <strong className="font-medium text-champagne-light">{user.email}</strong>. This exact address must be on the team access list.
            </p>
          )}
          <div className="flex gap-2">
            {denied.toLowerCase().includes('verify') && (
              <Button variant="ghost" disabled={resendingVerification} onClick={handleResendVerification}>
                {resendingVerification ? 'Sending…' : 'Resend verification email'}
              </Button>
            )}
            <Button onClick={logout}>Sign out</Button>
          </div>
          {verificationMessage && (
            <p role={verificationMessage.startsWith('Verification email sent') ? 'status' : 'alert'} className="text-sm text-champagne/70">
              {verificationMessage}
            </p>
          )}
        </GlassCard>
      </div>
    );
  }
  return <Ctx.Provider value={{ leads, emails, loading, emailsLoading, offline, refresh, moveLead, addLead, removeLeads, addEmail, sendEmail, patchEmail, removeEmail, toast, notify }}>{children}</Ctx.Provider>;
}

export function useLeads(): LeadsCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLeads must be used inside LeadsProvider');
  return c;
}
