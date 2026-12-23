import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

const WIDTHS = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

/**
 * Accessible dialog. A bottom sheet on phones, a centred panel on larger
 * screens. Escape and backdrop click close it, focus moves into the dialog,
 * Tab stays inside it, and focus returns to the trigger on close.
 */
const Modal = ({ open, onClose, title, subtitle, children, footer, size = 'md', dismissible = true }) => {
  const titleId = useId();
  const panelRef = useRef(null);
  const lastFocus = useRef(null);
  // Kept out of the effect below on purpose: pages pass a new onClose every time they
  // update, and starting over would move the cursor out of the box you're typing in.
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    lastFocus.current = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape' && dismissible) close.current?.();
      if (e.key !== 'Tab' || !panelRef.current?.contains(document.activeElement)) return;
      const stops = [...panelRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')];
      if (!stops.length) return;
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge || document.activeElement === panelRef.current) {
        e.preventDefault();
        (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      const focusable = panelRef.current?.querySelector('[data-autofocus], input, textarea, select, button:not([data-close])');
      (focusable || panelRef.current)?.focus?.();
    }, 30);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      lastFocus.current?.focus?.();
    };
  }, [open, dismissible]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center print:static print:block print:p-0 sm:items-center sm:p-4" role="presentation">
          <motion.div
            className="absolute inset-0 bg-ink-950/60 print:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => dismissible && onClose?.()}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            className={`on-paper relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-paper text-ink shadow-lift outline-none print:block print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:shadow-none sm:rounded-2xl ${WIDTHS[size] || WIDTHS.md}`}
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.24, ease: [0.2, 0.9, 0.2, 1] }}
          >
            {(title || dismissible) && (
              <div className="flex items-start gap-3 border-b border-line px-5 pb-4 pt-5 print:hidden sm:px-6">
                <div className="min-w-0 flex-1">
                  {title && <h2 id={titleId} className="text-2xl font-bold leading-tight">{title}</h2>}
                  {subtitle && <p className="mt-1.5 text-base text-muted">{subtitle}</p>}
                </div>
                {dismissible && (
                  <button
                    type="button"
                    data-close
                    onClick={onClose}
                    className="-mr-2 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-sunk hover:text-ink"
                    aria-label="Close dialog"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>
            )}
            <div className="flex-1 overflow-y-auto px-5 py-5 print:overflow-visible print:p-0 sm:px-6">{children}</div>
            {footer && (
              <div className="flex gap-2 border-t border-line px-5 py-4 print:hidden [&>*:last-child]:flex-1 sm:justify-end sm:px-6 sm:[&>*:last-child]:flex-none">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default Modal;
