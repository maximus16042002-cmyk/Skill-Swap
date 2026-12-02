import React from 'react';
import { Loader2 } from 'lucide-react';

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  className = '',
  onClick,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-semibold transition-all duration-150 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none active:scale-[0.98]';

  const variants = {
    primary: 'bg-gradient-to-r from-brand-700 via-brand-600 to-brand-800 hover:from-brand-600 hover:via-brand-500 hover:to-brand-700 text-white shadow-md shadow-brand-900/30 hover:shadow-lg hover:shadow-brand-900/40 focus-visible:ring-brand-500 border border-brand-400/30 ring-1 ring-gold-500/20',
    carmel: 'bg-gradient-to-r from-carmel-600 to-rose-700 hover:from-carmel-500 hover:to-rose-600 text-white shadow-md shadow-carmel-600/25 focus-visible:ring-rose-500 border border-rose-400/20',
    gold: 'bg-gradient-to-r from-amber-500 to-gold-600 hover:from-amber-400 hover:to-gold-500 text-slate-950 font-black shadow-md shadow-amber-500/25 focus-visible:ring-amber-400 border border-amber-300/30',
    secondary: 'bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900 active:bg-brand-200 border border-brand-200/80 dark:border-brand-800/80 focus-visible:ring-brand-400',
    outline: 'border border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-white/20 focus-visible:ring-brand-500 shadow-2xs backdrop-blur-xs',
    ghost: 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/80 focus-visible:ring-slate-400',
    white: 'bg-white text-slate-950 hover:bg-slate-100 active:bg-slate-200 border border-transparent shadow-xs font-bold focus-visible:ring-white',
    'ghost-white': 'text-white hover:bg-white/15 active:bg-white/25 border border-white/20 backdrop-blur-xs focus-visible:ring-white',
    danger: 'bg-rose-600 hover:bg-rose-500 text-white shadow-xs focus-visible:ring-rose-500',
    success: 'bg-emerald-700 hover:bg-emerald-600 text-white shadow-xs focus-visible:ring-emerald-500',
  };

  const sizes = {
    sm: 'text-xs px-3.5 py-1.5 gap-1.5',
    md: 'text-sm px-4.5 py-2 gap-2',
    lg: 'text-base px-6 py-2.5 gap-2.5',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin shrink-0" />}
      {children}
    </button>
  );
};

export default Button;
