import type { CSSProperties, ReactNode } from 'react';

interface GlassCardProps { children: ReactNode; className?: string; dark?: boolean; style?: CSSProperties; interactive?: boolean }

export default function GlassCard({ children, className = '', dark = false, style, interactive = true }: GlassCardProps) {
  const tone = dark
    ? 'bg-gradient-to-br from-burnt/45 to-burnt-dark/25 border-burnt-light/30'
    : 'bg-gradient-to-br from-white/[0.13] to-white/[0.03] border-white/15';
  const lift = interactive ? 'hover:-translate-y-[3px] hover:scale-[1.01] hover:from-white/[0.17]' : '';
  return (
    <div style={style}
      className={`glass-ring relative rounded-2xl border ${tone} shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_rgba(0,0,0,0.35)] backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_20px_50px_rgba(0,0,0,0.45)] ${lift} ${className}`}>
      {children}
    </div>
  );
}
