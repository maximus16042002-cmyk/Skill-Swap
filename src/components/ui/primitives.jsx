/**
 * Small presentational building blocks shared across the app.
 */
import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Star, Loader2 } from 'lucide-react';
import { usePageTitle } from '../../hooks/usePageTitle';

// -----------------------------------------------------------------
// Skeleton
// -----------------------------------------------------------------
export const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} aria-hidden="true" />;

// -----------------------------------------------------------------
// Empty state: what's missing, and what to do about it
// -----------------------------------------------------------------
export const EmptyState = ({ title, description, action, compact = false, className = '' }) => (
  <div className={`flex flex-col items-center justify-center text-center ${compact ? 'px-4 py-8' : 'px-6 py-16'} ${className}`}>
    <h3 className={`font-bold text-ink ${compact ? 'text-lg' : 'text-2xl'}`}>{title}</h3>
    {description && <p className="mt-2 max-w-md text-base text-muted">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

// -----------------------------------------------------------------
// Alert: what just happened, or what to fix
// -----------------------------------------------------------------
export const Alert = ({ tone = 'plain', title, children, className = '' }) => (
  <div
    role={tone === 'bad' ? 'alert' : 'status'}
    className={`rounded-lg px-4 py-3 text-base leading-snug ${tone === 'bad' ? 'bg-bad/10 text-bad' : 'bg-sunk text-ink'} ${className}`}
  >
    {title && <p className="font-bold">{title}</p>}
    {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
  </div>
);

// -----------------------------------------------------------------
// Linear progress
// -----------------------------------------------------------------
export const ProgressBar = ({ value = 0, className = '' }) => (
  <div className={`h-2 w-full overflow-hidden rounded-sm bg-line ${className}`}>
    <motion.div
      className="h-full rounded-sm bg-ink"
      initial={{ width: 0 }}
      animate={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    />
  </div>
);

// -----------------------------------------------------------------
// Stars
// -----------------------------------------------------------------
export const StarRating = ({ value = 0, size = 16, className = '', showValue = false, count }) => (
  <span
    role="img"
    aria-label={`${value.toFixed(1)} out of 5 stars${count === undefined ? '' : `, ${count} ${count === 1 ? 'review' : 'reviews'}`}`}
    className={`inline-flex items-center gap-1.5 ${className}`}
  >
    <span className="inline-flex">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i + 1));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-edge" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} className="fill-ink text-ink" />
            </span>
          </span>
        );
      })}
    </span>
    {showValue && <span className="text-sm font-semibold text-ink">{value.toFixed(1)}</span>}
    {count !== undefined && <span className="text-sm text-muted">({count})</span>}
  </span>
);

export const StarInput = ({ value, onChange, size = 32 }) => {
  const [hover, setHover] = React.useState(0);
  const labels = ['Poor', 'Fair', 'Good', 'Great', 'Outstanding'];
  const shown = hover || value;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <div className="-ml-1.5 flex" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} star${i > 1 ? 's' : ''}`}
            onMouseEnter={() => setHover(i)}
            onClick={() => onChange(i)}
            className="rounded-lg p-1.5"
          >
            <Star size={size} className={i <= shown ? 'fill-ink text-ink' : 'text-edge'} />
          </button>
        ))}
      </div>
      <span className={`text-lg ${shown ? 'font-semibold' : 'text-muted'}`}>{shown ? labels[shown - 1] : 'Pick a rating'}</span>
    </div>
  );
};

// -----------------------------------------------------------------
// Skill chip
// -----------------------------------------------------------------
const CHIP = 'border-line bg-page text-ink';

export const SkillChip = ({ skill, highlight = false, level, onRemove, size = 'md', className = '' }) => (
  <span className={`chip ${size === 'sm' ? 'px-2 py-0.5' : ''} ${highlight ? 'border-ink bg-paper font-semibold text-ink' : CHIP} ${className}`}>
    <span className="truncate">{skill}</span>
    {level && (
      <span className="flex gap-0.5" title={level.label}>
        {[1, 2, 3, 4].map((d) => (
          <span key={d} className={`h-1.5 w-1.5 rounded-full bg-current ${d <= level.dots ? '' : 'opacity-25'}`} />
        ))}
      </span>
    )}
    {onRemove && (
      <button type="button" onClick={onRemove} className="-my-1 -mr-1.5 ml-0.5 rounded p-1.5 text-muted hover:text-ink" aria-label={`Remove ${skill}`}>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
    )}
  </span>
);

// -----------------------------------------------------------------
// One option out of a few. Coral and green only for something you learn or teach.
// -----------------------------------------------------------------
const PICKED = {
  ink: 'border-ink bg-ink text-page',
  get: 'border-get bg-get text-get-on',
  give: 'border-give bg-give text-give-on',
};

export const Choice = ({ on, side = 'ink', className = '', children, ...props }) => (
  <button
    type="button"
    aria-pressed={on}
    className={`min-h-11 rounded-lg border px-3.5 py-1.5 text-left text-base font-medium leading-tight transition-colors ${on ? PICKED[side] : 'border-edge hover:border-ink'} ${className}`}
    {...props}
  >
    {children}
  </button>
);

// -----------------------------------------------------------------
// Status pill: the word does the work, the tone only sets the weight
// -----------------------------------------------------------------
const PILL_TONES = {
  quiet: 'bg-sunk text-muted',
  strong: 'bg-ink text-page',
};

export const Pill = ({ tone = 'quiet', children, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm font-semibold ${PILL_TONES[tone]} ${className}`}>
    {children}
  </span>
);

// -----------------------------------------------------------------
// Tabs: arrow keys move between them, as in any desktop app
// -----------------------------------------------------------------
export const Tabs = ({ tabs, value, onChange, layoutId = 'tabs', className = '', size = 'md', label }) => {
  const listRef = useRef(null);
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = tabs.findIndex((t) => t.id === value);
    const next = (at + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    listRef.current?.children[next]?.focus();
  };
  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`no-scrollbar flex max-w-full overflow-x-auto shadow-[inset_0_-1px_0_rgb(var(--line))] ${className}`}
    >
      {tabs.map((tab, i) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={tab.short ? `${tab.label} ${tab.count ?? ''}`.trim() : undefined}
            tabIndex={active || (!value && i === 0) ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`relative flex min-h-[46px] min-w-11 shrink-0 items-center gap-2 whitespace-nowrap px-3 font-semibold transition-colors first:pl-0 -outline-offset-2 sm:px-4 ${size === 'sm' ? 'text-[15px]' : 'text-base'} ${active ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            {tab.short ? <><span className="sm:hidden">{tab.short}</span><span className="hidden sm:inline">{tab.label}</span></> : tab.label}
            {tab.count > 0 && <span className={`tabular-nums ${active ? 'text-ink' : 'text-muted'} font-normal`}>{tab.count}</span>}
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-x-0 bottom-0 h-[3px] bg-ink"
                transition={{ type: 'spring', stiffness: 520, damping: 42 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

// -----------------------------------------------------------------
// Page header
// -----------------------------------------------------------------
export const PageHeader = ({ title, description, actions }) => {
  usePageTitle(title);
  return (
    <div className="mb-6 flex flex-col gap-5 sm:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="text-[2.25rem] font-bold leading-[1.05] text-ink sm:text-[3rem]">{title}</h1>
        {description && <p className="mt-2.5 max-w-2xl text-lg text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
};

// -----------------------------------------------------------------
// Spinner / Kbd
// -----------------------------------------------------------------
export const Spinner = ({ size = 18, className = '' }) => <Loader2 size={size} className={`animate-spin ${className}`} />;

export const Kbd = ({ children }) => (
  <kbd className="rounded border border-edge/60 px-1.5 py-0.5 font-sans text-sm leading-none text-muted">
    {children}
  </kbd>
);

// -----------------------------------------------------------------
// Toggle switch
// -----------------------------------------------------------------
export const Switch = ({ checked, onChange, label, description, id }) => (
  <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
    <span>
      <span className="block text-base font-semibold text-ink">{label}</span>
      {description && <span className="mt-0.5 block text-[15px] text-muted">{description}</span>}
    </span>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${checked ? 'bg-ink' : 'bg-edge'}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-paper transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  </label>
);
