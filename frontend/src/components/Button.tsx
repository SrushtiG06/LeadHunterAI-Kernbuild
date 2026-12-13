import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'ghost' }

export default function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  const styles = variant === 'primary'
    ? 'bg-burnt text-champagne-light border-white/15 hover:bg-burnt-dark shadow-md'
    : 'bg-white/[0.08] text-champagne-light border-white/15 hover:bg-white/[0.12]';
  return (
    <button
      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all active:scale-95 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burnt ${styles} ${className}`}
      {...props}
    />
  );
}
