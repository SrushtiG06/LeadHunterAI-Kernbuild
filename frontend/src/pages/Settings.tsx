import { useEffect, useState } from 'react';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useLeads } from '../context/LeadsContext';
import { getScoring, rescoreAll, saveScoring } from '../lib/api';
import { DEFAULT_WEIGHTS, WEIGHT_LABELS } from '../lib/scoring';

export default function Settings() {
  const { offline, notify, refresh } = useLeads();
  const { user, updateDisplayName, resetPassword } = useAuth();
  const [w, setW] = useState<Record<string, number>>(DEFAULT_WEIGHTS);
  const [profileName, setProfileName] = useState(user?.displayName ?? '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!offline) getScoring().then(setW).catch(() => notify('Could not load scoring rules'));
  }, [offline]);
  useEffect(() => setProfileName(user?.displayName ?? ''), [user?.uid, user?.displayName]);

  const total = Object.values(w).reduce((a, b) => a + b, 0);
  const run = async (job: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try { await job(); notify(done); } catch (e) { notify(e instanceof Error ? e.message : 'Something went wrong'); } finally { setBusy(false); }
  };
  const saveProfile = () => {
    const name = profileName.trim();
    if (name) void run(() => updateDisplayName(name), 'Profile updated');
  };
  const sendPasswordReset = () => {
    const email = user?.email;
    if (email) void run(() => resetPassword(email), 'Password reset email sent. Check your inbox.');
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
      <GlassCard className="space-y-4 p-6">
        <div>
          <h2 className="font-semibold">Profile</h2>
          <p className="text-sm text-champagne/60">Edit your account name and manage your sign-in password.</p>
        </div>
        <label className="block space-y-1 text-sm">
          <span className="text-champagne/60">Display name</span>
          <input value={profileName} maxLength={100} autoComplete="name" onChange={(e) => setProfileName(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 outline-none transition focus:border-burnt-light" />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-champagne/60">Sign-in email</span>
          <input value={user?.email ?? ''} readOnly aria-readonly="true"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-champagne/60" />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !profileName.trim() || profileName.trim() === (user?.displayName ?? '')} onClick={saveProfile}>Save profile</Button>
          <Button type="button" variant="ghost" disabled={busy || !user?.email} onClick={sendPasswordReset}>Send password reset link</Button>
        </div>
      </GlassCard>
    </div>
  );
}
