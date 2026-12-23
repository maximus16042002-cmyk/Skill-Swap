import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { buttonClass } from '../common/buttonStyles';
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
  const position = useAnchoredPosition(inputRef, listRef, showList, { offset: 6, matchWidth: true, limit: 240 });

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
          onFocus={() => setOpen(Boolean(value))}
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
          className={buttonClass({ variant: 'outline' })}
        >
          Add
        </button>
      </div>
      {showList && createPortal(
        <ul ref={listRef} style={{ ...anchoredStyle(position), maxHeight: Math.min(240, position?.maxHeight ?? 240) }} className="z-[75] overflow-auto rounded-xl border border-line bg-paper p-1.5 text-ink shadow-lift" role="listbox">
          {options.map((opt, i) => (
            <li key={opt} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); submit(opt); }}
                onMouseEnter={() => setHighlight(i)}
                className={`flex min-h-11 w-full items-center justify-between rounded-lg px-3 py-2 text-left text-base ${i === highlight ? 'bg-sunk' : ''}`}
              >
                {opt}
                <Plus size={16} className="text-muted" aria-hidden="true" />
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
