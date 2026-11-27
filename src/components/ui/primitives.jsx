/**
 * Small presentational building blocks shared across the app.
 */
import React from 'react';
import { motion } from 'framer-motion';
import { Star, Loader2 } from 'lucide-react';
import { categorizeSkill } from '../../utils/skillCatalog';

// -----------------------------------------------------------------
// Skeleton
// -----------------------------------------------------------------
export const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} aria-hidden="true" />;

export const CardSkeleton = ({ lines = 3 }) => (
  <div className="surface p-5">
    <div className="flex items-center gap-3">
      <Skeleton className="h-12 w-12 rounded-2xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
    <div className="mt-5 space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={`h-3 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  </div>
);

// -----------------------------------------------------------------
// Empty state
// -----------------------------------------------------------------
export const EmptyState = ({ icon: Icon, title, description, action, compact = false, className = '' }) => (
  <div className={`flex flex-col items-center justify-center text-center ${compact ? 'px-4 py-8' : 'px-6 py-14'} ${className}`}>
    {Icon && (
      <div className="relative mb-4">
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-brand-500/30 to-carmel-500/30 blur-xl" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-brand-600 shadow-card dark:border-white/10 dark:bg-slate-900 dark:text-brand-300">
          <Icon size={24} />
        </div>
      </div>
    )}
    <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
    {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

// -----------------------------------------------------------------
// Progress ring
// -----------------------------------------------------------------
export const ProgressRing = ({ value = 0, size = 64, stroke = 6, className = '', gradientId, children, tone = 'brand' }) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, value));
  const id = gradientId || `ring-${tone}-${size}`;
  const stops = {
    brand: ['#60a5fa', '#a78bfa', '#fb7185'],
    gold: ['#fde68a', '#f59e0b', '#ea580c'],
    emerald: ['#6ee7b7', '#10b981', '#0d9488'],
  }[tone] || ['#60a5fa', '#a78bfa', '#fb7185'];
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="50%" stopColor={stops[1]} />
            <stop offset="100%" stopColor={stops[2]} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} className="fill-none stroke-slate-200 dark:stroke-white/10" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          fill="none"
          stroke={`url(#${id})`}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped) }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
};

// -----------------------------------------------------------------
// Linear progress
// -----------------------------------------------------------------
export const ProgressBar = ({ value = 0, className = '', tone = 'brand' }) => {
  const gradient = {
    brand: 'from-brand-500 via-violet-500 to-carmel-500',
    gold: 'from-amber-300 via-gold-500 to-orange-500',
    emerald: 'from-emerald-400 to-teal-500',
  }[tone];
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10 ${className}`}>
      <motion.div
        className={`h-full rounded-full bg-gradient-to-r ${gradient}`}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
};

// -----------------------------------------------------------------
// Stars
// -----------------------------------------------------------------
export const StarRating = ({ value = 0, size = 14, className = '', showValue = false, count }) => (
  <span className={`inline-flex items-center gap-1 ${className}`} aria-label={`${value.toFixed(1)} out of 5 stars`}>
    <span className="inline-flex">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i + 1));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-slate-300 dark:text-slate-600" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} className="fill-amber-400 text-amber-400" />
            </span>
          </span>
        );
      })}
    </span>
    {showValue && <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{value.toFixed(1)}</span>}
    {count !== undefined && <span className="text-xs text-slate-400">({count})</span>}
  </span>
);

export const StarInput = ({ value, onChange, size = 32 }) => {
  const [hover, setHover] = React.useState(0);
  const labels = ['Poor', 'Fair', 'Good', 'Great', 'Outstanding'];
  const shown = hover || value;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-1.5" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <motion.button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} star${i > 1 ? 's' : ''}`}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onMouseEnter={() => setHover(i)}
            onClick={() => onChange(i)}
            className="rounded-lg p-0.5"
          >
            <Star size={size} className={i <= shown ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]' : 'text-slate-300 dark:text-slate-600'} />
          </motion.button>
        ))}
      </div>
      <span className="h-5 text-sm font-bold text-amber-500">{shown ? labels[shown - 1] : 'Tap to rate'}</span>
    </div>
  );
};

// -----------------------------------------------------------------
// Skill chip with category colour
// -----------------------------------------------------------------
const CATEGORY_TONES = {
  Programming: 'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-300',
  Design: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/25 dark:bg-violet-500/10 dark:text-violet-300',
  Languages: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300',
  Photography: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300',
  Music: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300',
  Fitness: 'border-lime-200 bg-lime-50 text-lime-700 dark:border-lime-500/25 dark:bg-lime-500/10 dark:text-lime-300',
  Academics: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-300',
  Career: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-300',
  Other: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300',
};

export const categoryTone = (category) => CATEGORY_TONES[category] || CATEGORY_TONES.Other;

export const SkillChip = ({ skill, highlight = false, level, onRemove, size = 'md', className = '' }) => {
  const tone = highlight
    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-400/30 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300'
    : categoryTone(categorizeSkill(skill));
  return (
    <span className={`chip ${size === 'sm' ? 'px-2 py-0.5 text-[11px]' : ''} ${tone} ${className}`}>
      {highlight && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
      <span className="truncate">{skill}</span>
      {level && (
        <span className="flex gap-0.5" title={level.label}>
          {[1, 2, 3, 4].map((d) => (
            <span key={d} className={`h-1.5 w-1.5 rounded-full ${d <= level.dots ? 'bg-current' : 'bg-current opacity-20'}`} />
          ))}
        </span>
      )}
      {onRemove && (
        <button type="button" onClick={onRemove} className="-mr-1 ml-0.5 rounded-full p-0.5 opacity-60 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10" aria-label={`Remove ${skill}`}>
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      )}
    </span>
  );
};

// -----------------------------------------------------------------
// Status pill
// -----------------------------------------------------------------
const PILL_TONES = {
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  rose: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300',
  brand: 'bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-300',
  gold: 'bg-amber-100 text-amber-900 dark:bg-gold-500/20 dark:text-gold-300',
  violet: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
};

export const Pill = ({ tone = 'slate', children, dot = false, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${PILL_TONES[tone] || PILL_TONES.slate} ${className}`}>
    {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
    {children}
  </span>
);

// -----------------------------------------------------------------
// Segmented tabs with animated indicator
// -----------------------------------------------------------------
export const Tabs = ({ tabs, value, onChange, layoutId = 'tabs', className = '', size = 'md' }) => (
  <div className={`inline-flex max-w-full overflow-x-auto no-scrollbar rounded-2xl border border-slate-200 bg-slate-100/80 p-1 dark:border-white/[0.07] dark:bg-white/[0.04] ${className}`} role="tablist">
    {tabs.map((tab) => {
      const active = tab.id === value;
      const Icon = tab.icon;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`relative flex shrink-0 items-center gap-1.5 rounded-xl font-bold transition-colors ${size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'} ${active ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
        >
          {active && (
            <motion.span
              layoutId={layoutId}
              className="absolute inset-0 rounded-xl bg-white shadow-sm dark:bg-white/10"
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
            />
          )}
          <span className="relative flex items-center gap-1.5">
            {Icon && <Icon size={size === 'sm' ? 13 : 15} />}
            {tab.label}
            {tab.count > 0 && (
              <span className={`min-w-[1.25rem] rounded-full px-1.5 py-0.5 text-[10px] leading-none ${active ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>
                {tab.count}
              </span>
            )}
          </span>
        </button>
      );
    })}
  </div>
);

// -----------------------------------------------------------------
// Page header
// -----------------------------------------------------------------
export const PageHeader = ({ eyebrow, title, description, actions, icon: Icon }) => (
  <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
      <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        {Icon && (
          <span className="hidden h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 via-violet-600 to-carmel-600 text-white shadow-glow-brand sm:flex">
            <Icon size={20} />
          </span>
        )}
        {title}
      </h1>
      {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

// -----------------------------------------------------------------
// Section card with header
// -----------------------------------------------------------------
export const Section = ({ title, icon: Icon, action, children, className = '', bodyClassName = 'p-5', subtitle }) => (
  <section className={`surface overflow-hidden ${className}`}>
    {(title || action) && (
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-white/[0.06]">
        <div className="flex min-w-0 items-center gap-2.5">
          {Icon && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
              <Icon size={16} />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-sm font-black text-slate-900 dark:text-white">{title}</h2>
            {subtitle && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
    )}
    <div className={bodyClassName}>{children}</div>
  </section>
);

// -----------------------------------------------------------------
// Stat tile
// -----------------------------------------------------------------
export const StatTile = ({ icon: Icon, label, value, hint, tone = 'brand', onClick }) => {
  const tones = {
    brand: 'from-brand-500/15 to-brand-500/0 text-brand-600 dark:text-brand-300',
    carmel: 'from-carmel-500/15 to-carmel-500/0 text-carmel-600 dark:text-carmel-300',
    gold: 'from-amber-500/20 to-amber-500/0 text-amber-600 dark:text-amber-300',
    emerald: 'from-emerald-500/15 to-emerald-500/0 text-emerald-600 dark:text-emerald-300',
    violet: 'from-violet-500/15 to-violet-500/0 text-violet-600 dark:text-violet-300',
  };
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp onClick={onClick} className={`surface group relative overflow-hidden p-4 text-left ${onClick ? 'surface-interactive cursor-pointer' : ''}`}>
      <div className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl ${tones[tone]}`} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1.5 text-2xl font-black tabular-nums text-slate-900 dark:text-white">{value}</p>
          {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
        </div>
        {Icon && (
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${tones[tone]}`}>
            <Icon size={18} />
          </span>
        )}
      </div>
    </Comp>
  );
};

// -----------------------------------------------------------------
// Spinner / Kbd
// -----------------------------------------------------------------
export const Spinner = ({ size = 18, className = '' }) => <Loader2 size={size} className={`animate-spin ${className}`} />;

export const Kbd = ({ children }) => (
  <kbd className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-sans text-[10px] font-bold text-slate-500 shadow-sm dark:border-white/15 dark:bg-white/5 dark:text-slate-400">
    {children}
  </kbd>
);

// -----------------------------------------------------------------
// Toggle switch
// -----------------------------------------------------------------
export const Switch = ({ checked, onChange, label, description, id }) => (
  <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4">
    <span>
      <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">{label}</span>
      {description && <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{description}</span>}
    </span>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${checked ? 'bg-brand-600' : 'bg-slate-300 dark:bg-white/15'}`}
    >
      <motion.span layout className={`inline-block h-5 w-5 rounded-full bg-white shadow ${checked ? 'ml-[22px]' : 'ml-0.5'}`} transition={{ type: 'spring', stiffness: 600, damping: 35 }} />
    </button>
  </label>
);
