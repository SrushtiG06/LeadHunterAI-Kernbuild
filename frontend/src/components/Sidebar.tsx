import Magnetic from './Magnetic';
import { useAuth } from '../context/AuthContext';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Mail, KanbanSquare, Settings, Crosshair, X, LogOut } from 'lucide-react';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leads', label: 'Leads', icon: Users },
  { to: '/emails', label: 'Emails', icon: Mail },
  { to: '/crm', label: 'CRM', icon: KanbanSquare },
  { to: '/settings', label: 'Settings', icon: Settings },
];

interface SidebarProps { open: boolean; onClose: () => void }

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-burnt-dark/30 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-3 left-3 z-40 flex w-60 flex-col rounded-2xl border border-white/15 bg-gradient-to-b from-white/[0.12] to-white/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_rgba(0,0,0,0.35)] backdrop-blur-2xl backdrop-saturate-150 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-[110%]'}`}>
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="relative h-10 w-10"><span className="absolute inset-0 animate-pulse-ring rounded-xl bg-burnt/40" /><span className="absolute inset-0 animate-pulse-ring rounded-xl bg-champagne/40 [animation-delay:1.5s]" /><div className="relative grid h-10 w-10 place-items-center rounded-xl bg-burnt text-champagne shadow-md"><Crosshair size={20} /></div></div>
          <div>
            <p className="font-semibold leading-tight">LeadHunter AI</p>
            <p className="text-xs text-champagne/60">KernBuild</p>
          </div>
          <button onClick={onClose} className="ml-auto lg:hidden" aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="flex flex-col gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <Magnetic key={to} strength={0.12}><NavLink to={to} end={to === '/'} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-burnt text-champagne-light shadow-md' : 'text-champagne-light hover:translate-x-1 hover:bg-white/[0.12]'}`}>
              <Icon size={18} />{label}
            </NavLink></Magnetic>
          ))}
        </nav>
        <div className="mt-auto space-y-2 border-t border-white/10 px-2 pt-3">
          <p className="truncate text-xs text-champagne/60" title={user?.email ?? ''}>{user?.displayName || user?.email}</p>
          <button onClick={logout} className="flex items-center gap-2 text-sm text-champagne/80 transition hover:text-champagne-light"><LogOut size={14} />Sign out</button>
        </div>
      </aside>
    </>
  );
}