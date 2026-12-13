import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Menu, Plus, Search, Sparkles } from 'lucide-react';
import Button from './Button';
import Magnetic from './Magnetic';
import AddLeadModal from './AddLeadModal';
import DiscoveryOverlay from './DiscoveryOverlay';

export default function Header({ title, onMenu }: { title: string; onMenu: () => void }) {
  const [scanning, setScanning] = useState(false);
  const [adding, setAdding] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const search = searchParams.get('q') ?? '';
  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/leads?q=${encodeURIComponent(query)}` : '/leads');
  };
  return (
    <>
      <header className="sticky top-3 z-20 flex items-center gap-3 rounded-2xl border border-white/15 bg-gradient-to-r from-white/[0.12] to-white/[0.05] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl backdrop-saturate-150">
        <button onClick={onMenu} className="lg:hidden" aria-label="Open menu"><Menu size={20} /></button>
        <h1 className="text-lg font-semibold">{title}</h1>
        <form onSubmit={submitSearch} role="search" className="ml-auto hidden items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm transition focus-within:border-burnt focus-within:ring-4 focus-within:ring-burnt/10 md:flex">
          <Search size={16} className="text-champagne/60" />
          <input aria-label="Search companies" value={search} onChange={(e) => {
            const params = new URLSearchParams(searchParams);
            if (e.target.value) params.set('q', e.target.value);
            else params.delete('q');
            navigate(`/leads${params.toString() ? `?${params.toString()}` : ''}`, { replace: true });
          }} placeholder="Search companies" className="w-48 bg-transparent outline-none placeholder:text-champagne/40" />
        </form>
        <Button variant="ghost" onClick={() => setAdding(true)}><Plus size={16} /><span className="hidden sm:inline">Add lead</span></Button>
        <Magnetic strength={0.3}>
          <Button onClick={() => setScanning(true)}><Sparkles size={16} /><span className="hidden sm:inline">Find leads</span></Button>
        </Magnetic>
      </header>
      {adding && <AddLeadModal onClose={() => setAdding(false)} />}
      {scanning && <DiscoveryOverlay onClose={() => setScanning(false)} />}
    </>
  );
}
