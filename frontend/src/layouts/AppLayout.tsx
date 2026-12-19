import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import Background from '../components/Background';
import { useLeads } from '../context/LeadsContext';

const titles: Record<string, string> = {
  '/': 'Dashboard', '/leads': 'Leads', '/emails': 'Emails', '/crm': 'CRM', '/settings': 'Settings',
};

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { toast, offline, loading } = useLeads();
  return (
    <div className="min-h-screen">
      <Background />
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="relative z-10 px-3 pb-8 lg:pl-[16.5rem]">
        <Header title={titles[pathname] ?? 'Lead detail'} onMenu={() => setOpen(true)} />
        {loading && <div role="status" className="mx-auto mt-4 max-w-6xl text-sm text-champagne/60">Loading leads…</div>}
        {offline && <div role="alert" className="mx-auto mt-4 max-w-6xl rounded-xl border border-amber-200/20 bg-amber-900/20 px-4 py-3 text-sm text-champagne-light">
          Backend unavailable. No sample data is shown; connect the API to search, research, and save leads.
        </div>}
        <main key={pathname} className="mx-auto mt-6 max-w-6xl animate-rise"><Outlet /></main>
      </div>
      {toast && (
        <div role={toast.kind === 'error' ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-50 flex max-w-sm animate-rise items-center gap-2 rounded-xl px-4 py-3 text-sm text-champagne-light shadow-xl ${toast.kind === 'error' ? 'bg-red-900' : 'bg-burnt'}`}>
          {toast.kind === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
