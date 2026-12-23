/** Shared look for buttons and for links that act like buttons. */
const BASE = 'inline-flex shrink-0 items-center justify-center rounded-lg text-center font-semibold leading-tight transition-colors duration-150 cursor-pointer select-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const INK = 'bg-ink text-page hover:bg-ink/85 active:bg-ink/75';
const OUTLINE = 'border border-edge bg-transparent text-ink hover:border-ink hover:bg-ink/5 active:bg-ink/10';
const QUIET = 'bg-transparent text-ink hover:bg-ink/[0.07] active:bg-ink/10';

const VARIANTS = {
  primary: INK,
  outline: OUTLINE,
  ghost: QUIET,
  secondary: 'bg-sunk text-ink hover:bg-line active:bg-line',
  danger: 'border border-bad/50 bg-transparent text-bad hover:border-bad hover:bg-bad/10',
  // Older pages still ask for these names.
  success: INK,
  carmel: INK,
  gold: INK,
  white: 'bg-white text-ink-950 hover:bg-white/90',
  'ghost-white': 'border border-white/40 text-white hover:bg-white/10',
};

const SIZES = {
  sm: 'min-h-11 gap-1.5 px-3.5 py-2 text-[15px] sm:min-h-10',
  md: 'min-h-11 gap-2 px-4 py-2 text-base',
  lg: 'min-h-[3.25rem] gap-2.5 px-6 py-3 text-lg',
  // One icon and an aria-label. Add a width and padding to show words on wider screens.
  icon: 'h-11 w-11 gap-2',
};

export const buttonClass = ({ variant = 'primary', size = 'md', className = '' } = {}) =>
  `${BASE} ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`;
