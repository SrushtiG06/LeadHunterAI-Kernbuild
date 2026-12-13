import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Crosshair } from 'lucide-react';
import Background from '../components/Background';
import Button from '../components/Button';
import GlassCard from '../components/GlassCard';
import { friendlyAuthError, useAuth } from '../context/AuthContext';
import { firebaseConfigured } from '../lib/firebase';

const input = 'w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm outline-none transition placeholder:text-champagne/40 focus:border-burnt-light focus:ring-4 focus:ring-burnt/20';

export default function Login() {
  const { user, login, register, loginWithGoogle, resetPassword } = useAuth();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (user) return <Navigate to="/" replace />;

  const run = async (job: () => Promise<void>, done = '') => {
    setBusy(true); setError(''); setInfo('');
    try { await job(); if (done) setInfo(done); } catch (e) { setError(friendlyAuthError(e)); } finally { setBusy(false); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(() => (mode === 'signin' ? login(email, password) : register(name.trim(), email, password)));
  };

  return (
    <div className="relative grid min-h-screen place-items-center p-4">
      <Background />
      <div className="relative z-10 w-full max-w-md animate-rise">
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-burnt text-champagne shadow-md"><Crosshair size={22} /></div>
          <div><p className="text-lg font-semibold leading-tight">LeadHunter AI</p><p className="text-xs text-champagne/60">KernBuild</p></div>
        </div>
        <GlassCard interactive={false} className="space-y-4 p-6">
          <h1 className="text-xl font-semibold">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h1>
          {!firebaseConfigured && (
            <p role="alert" className="rounded-xl border border-burnt-light/40 bg-burnt/20 p-3 text-sm">
              Firebase isn't set up yet. Fill in the <code>VITE_FIREBASE_*</code> values in <code>frontend/.env</code> and restart <code>npm run dev</code>.
            </p>
          )}
          <form onSubmit={submit} className="space-y-3">
            {mode === 'register' && <input required placeholder="Full name" autoComplete="name" className={input} value={name} onChange={(e) => setName(e.target.value)} />}
            <input required type="email" placeholder="Work email" autoComplete="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
            <input required type="password" minLength={6} placeholder="Password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p role="alert" className="text-sm text-burnt-light">{error}</p>}
            {info && <p role="status" className="text-sm text-champagne/80">{info}</p>}
            <Button type="submit" disabled={busy || !firebaseConfigured} className="w-full justify-center">{mode === 'signin' ? 'Sign in' : 'Create account'}</Button>
          </form>
          <Button variant="ghost" disabled={busy || !firebaseConfigured} onClick={() => run(loginWithGoogle)} className="w-full justify-center">Continue with Google</Button>
          <div className="flex items-center justify-between text-sm text-champagne/70">
            <button type="button" className="hover:text-champagne-light" onClick={() => { setMode(mode === 'signin' ? 'register' : 'signin'); setError(''); setInfo(''); }}>
              {mode === 'signin' ? 'Need an account? Register' : 'Have an account? Sign in'}
            </button>
            {mode === 'signin' && (
              <button type="button" className="hover:text-champagne-light" disabled={!email || busy}
                onClick={() => run(() => resetPassword(email), 'Password reset email sent. Check your inbox.')}>Forgot password?</button>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
