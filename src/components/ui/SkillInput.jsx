import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { useAnchoredPosition, anchoredStyle } from './useAnchoredPosition';
import { suggestSkills } from '../../utils/skillCatalog';

/**
 * Text input with catalog autocomplete for adding skills/interests.
 * Calls onAdd(skill) — the parent persists it and handles duplicates.
 */
const SkillInput = ({ onAdd, existing = [], extraSuggestions = [], placeholder = 'Add a skill…', disabled = false, suggestions: useSuggestions = true, id }) => {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const options = useMemo(
    () => (useSuggestions ? suggestSkills(value, existing, extraSuggestions, 7) : []),
    [value, existing, extraSuggestions, useSuggestions]
  );

  const showList = open && options.length > 0;
  // Portal + fixed positioning so the list is never clipped by the card around it.
  const position = useAnchoredPosition(inputRef, listRef, showList, { offset: 6, matchWidth: true });

  const submit = async (skill) => {
    const clean = String(skill || '').trim();
    if (!clean || busy) return;
    setBusy(true);
    try {
      const ok = await onAdd(clean);
      if (ok !== false) {
        setValue('');
        setHighlight(0);
      }
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' && options.length) {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h + 1) % options.length);
    } else if (e.key === 'ArrowUp' && options.length) {
      e.preventDefault();
      setHighlight((h) => (h - 1 + options.length) % options.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submit(open && value && options[highlight] && options[highlight].toLowerCase().startsWith(value.toLowerCase()) ? options[highlight] : value);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input
          id={id}
          ref={inputRef}
          value={value}
          disabled={disabled || busy}
          onChange={(e) => { setValue(e.target.value); setOpen(true); setHighlight(0); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          maxLength={60}
          className="field"
          role="combobox"
          aria-expanded={showList}
          aria-autocomplete="list"
        />
        <button
          type="button"
          onClick={() => submit(value)}
          disabled={!value.trim() || busy || disabled}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 text-sm font-bold text-white transition hover:bg-brand-500 disabled:opacity-40"
        >
          <Plus size={16} /> Add
        </button>
      </div>
      {showList && createPortal(
        <ul ref={listRef} style={{ ...anchoredStyle(position), maxHeight: Math.min(240, position?.maxHeight ?? 240) }} className="z-[75] overflow-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-slate-900" role="listbox">
          {options.map((opt, i) => (
            <li key={opt} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); submit(opt); }}
                onMouseEnter={() => setHighlight(i)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm ${i === highlight ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200' : 'text-slate-700 dark:text-slate-300'}`}
              >
                {opt}
                <Plus size={14} className="opacity-50" />
              </button>
            </li>
          ))}
        </ul>,
        document.body
      )}
    </div>
  );
};

export default SkillInput;
