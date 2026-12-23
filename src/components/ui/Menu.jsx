import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAnchoredPosition, anchoredStyle } from './useAnchoredPosition';

/**
 * Click-to-open dropdown. `trigger` is a render prop receiving { open, toggle }.
 * The panel renders in a portal with fixed positioning, so a section with
 * `overflow-hidden` can never clip it. Up and Down move through the items,
 * Escape closes it and puts focus back on the button that opened it.
 */
const Menu = ({ trigger, children, align = 'right', width = 'w-64', className = '', role = 'menu', label }) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);
  const panelRef = useRef(null);
  const position = useAnchoredPosition(anchorRef, panelRef, open, { align });

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (anchorRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        anchorRef.current?.querySelector('button')?.focus();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const items = [...(panelRef.current?.querySelectorAll('button, a[href]') || [])];
      if (!items.length) return;
      e.preventDefault();
      const at = items.indexOf(document.activeElement);
      const next = e.key === 'ArrowDown' ? (at + 1) % items.length : (at <= 0 ? items.length - 1 : at - 1);
      items[next].focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const fromTop = position?.placement !== 'top';

  return (
    <div className={`relative ${className}`} ref={anchorRef}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={panelRef}
              initial={{ opacity: 0, y: fromTop ? -6 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              style={anchoredStyle(position)}
              className={`z-[75] ${width} overflow-y-auto rounded-xl border border-line bg-paper p-1.5 text-ink shadow-lift`}
              onClick={() => setOpen(false)}
              role={role}
              aria-label={label}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

export const MenuItem = ({ icon: Icon, children, onClick, danger = false, hint }) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-base font-medium -outline-offset-2 transition-colors ${danger ? 'text-bad hover:bg-bad/10' : 'text-ink hover:bg-sunk'}`}
  >
    {Icon && <Icon size={18} className="shrink-0 text-muted" aria-hidden="true" />}
    <span className="flex-1">{children}</span>
    {hint && <span className="text-sm text-muted">{hint}</span>}
  </button>
);

export const MenuDivider = () => <div className="my-1.5 h-px bg-line" role="separator" />;

export default Menu;
