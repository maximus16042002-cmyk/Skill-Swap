import React from 'react';
import { Search } from 'lucide-react';

/** Filters the list below it as you type. */
const SearchBox = ({ label, value, onChange, placeholder, className = '' }) => (
  <div className={`relative ${className}`}>
    <Search size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="field pl-11" aria-label={label} autoComplete="off" />
  </div>
);

export default SearchBox;
