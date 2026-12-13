import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string }).code ?? '';
  const known: Record<string, string> = {
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/wrong-password': 'Email or password is incorrect.',
    'auth/user-not-found': 'Email or password is incorrect.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/invalid-email': 'That email address does not look right.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
    'auth/popup-closed-by-user': 'The Google window was closed before signing in.',
    'auth/network-request-failed': 'Network problem. Check your connection and try again.',
    'auth/operation-not-allowed': 'This sign-in method is switched off. In the Firebase console go to Authentication → Sign-in method and enable it.',
    'auth/configuration-not-found': 'Login is not turned on for this Firebase project. In the Firebase console open Authentication and click Get started.',
    'auth/invalid-api-key': 'The Firebase API key in frontend/.env is wrong. Copy it again from the Firebase console and restart npm run dev.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'The Firebase API key in frontend/.env is wrong. Copy it again from the Firebase console and restart npm run dev.',
    'auth/unauthorized-domain': 'This address is not allowed in Firebase. Add it under Authentication → Settings → Authorized domains.',
  };
  if (known[code]) return known[code];
  const message = (err as { message?: string }).message ?? '';
  return `Something went wrong${code ? ` (${code})` : message ? ` (${message})` : ''}. Please try again.`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [, setProfileRevision] = useState(0);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); });
  }, []);

  const need = () => { if (!auth) throw new Error('Firebase is not configured'); return auth; };
  const value: AuthCtx = {
    user, loading,
    login: async (email, password) => { await signInWithEmailAndPassword(need(), email, password); },
    register: async (name, email, password) => {
      const cred = await createUserWithEmailAndPassword(need(), email, password);
      await updateProfile(cred.user, { displayName: name });
      await sendEmailVerification(cred.user);
    },
    loginWithGoogle: async () => { await signInWithPopup(need(), new GoogleAuthProvider()); },
    resetPassword: async (email) => { await sendPasswordResetEmail(need(), email); },
    updateDisplayName: async (name) => {
      const current = need().currentUser;
      if (!current) throw new Error('You must be signed in to edit your profile');
      await updateProfile(current, { displayName: name });
      setProfileRevision((revision) => revision + 1);
    },
    resendVerification: async () => { if (need().currentUser) await sendEmailVerification(need().currentUser!); },
    logout: async () => { await signOut(need()); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}