import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, X, Sparkles } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
  celebrate: Sparkles,
};

const TONES = {
  success: 'text-emerald-500',
  error: 'text-rose-500',
  info: 'text-brand-500',
  celebrate: 'text-amber-400',
};

/**
 * Lightweight toast system: toast.success('Saved'), toast.error(err.message),
 * toast.info(title, { description, action: { label, onClick } }).
 */
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const push = useCallback((type, title, opts = {}) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const toast = { id, type, title, description: opts.description, action: opts.action, avatar: opts.avatar };
    setToasts((list) => [...list.slice(-3), toast]);
    const duration = opts.duration ?? (type === 'error' ? 6000 : 4200);
    timers.current.set(id, setTimeout(() => dismiss(id), duration));
    return id;
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (title, opts) => push('success', title, opts),
    error: (title, opts) => push('error', title, opts),
    info: (title, opts) => push('info', title, opts),
    celebrate: (title, opts) => push('celebrate', title, opts),
    dismiss,
  }), [push, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end" aria-live="polite">
          <AnimatePresence initial={false}>
            {toasts.map((t) => {
              const Icon = ICONS[t.type] || Info;
              return (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 pr-2.5 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95"
                  role={t.type === 'error' ? 'alert' : 'status'}
                >
                  {t.avatar || <Icon size={20} className={`mt-0.5 shrink-0 ${TONES[t.type]}`} />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{t.title}</p>
                    {t.description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{t.description}</p>}
                    {t.action && (
                      <button
                        type="button"
                        onClick={() => { t.action.onClick(); dismiss(t.id); }}
                        className="mt-2 text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
                      >
                        {t.action.label} →
                      </button>
                    )}
                  </div>
                  <button type="button" onClick={() => dismiss(t.id)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10" aria-label="Dismiss notification">
                    <X size={14} />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
