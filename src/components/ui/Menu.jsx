import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAnchoredPosition, anchoredStyle } from './useAnchoredPosition';

/**
 * Click-to-open dropdown. `trigger` is a render prop receiving { open, toggle }.
 * The panel renders in a portal with fixed positioning, so cards and sections
 * with `overflow-hidden` can never clip it.
 */
const Menu = ({ trigger, children, align = 'right', width = 'w-56', className = '' }) => {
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
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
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
              initial={{ opacity: 0, y: fromTop ? -6 : 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: fromTop ? -6 : 6, scale: 0.97 }}
              transition={{ duration: 0.14 }}
              style={anchoredStyle(position)}
              className={`z-[75] ${width} ${fromTop ? (align === 'right' ? 'origin-top-right' : 'origin-top-left') : (align === 'right' ? 'origin-bottom-right' : 'origin-bottom-left')} overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-slate-900`}
              onClick={() => setOpen(false)}
              role="menu"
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
    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${danger ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]'}`}
  >
    {Icon && <Icon size={16} className="shrink-0 opacity-70" />}
    <span className="flex-1">{children}</span>
    {hint && <span className="text-[10px] font-bold text-slate-400">{hint}</span>}
  </button>
);

export const MenuDivider = () => <div className="my-1 h-px bg-slate-100 dark:bg-white/[0.06]" />;

export default Menu;
