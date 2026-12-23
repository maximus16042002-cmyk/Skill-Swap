import React from 'react';

/** Two paper arrows passing each other: the swap slip at its smallest. */
export const LogoMark = ({ className = 'h-7 w-auto' }) => (
  <svg viewBox="0 0 40 30" className={className} strokeWidth="2.5" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M2.5 3h21l6.5 5-6.5 5h-21z" className="fill-get stroke-get" />
    <path d="M37.5 17h-21L10 22l6.5 5h21z" className="fill-give stroke-give" />
  </svg>
);

/** Shown while a page or your sign-in loads. */
export const LoadingMark = ({ className = '' }) => (
  <div role="status" className={`flex items-center justify-center ${className}`}>
    <LogoMark className="loading-mark h-12 w-auto overflow-visible" />
    <span className="sr-only">Loading</span>
  </div>
);

const Logo = ({ className = '', markClassName }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <LogoMark className={markClassName} />
    <span className="whitespace-nowrap text-[1.375rem] font-bold leading-none text-ink">skill swap</span>
  </span>
);

export default Logo;
