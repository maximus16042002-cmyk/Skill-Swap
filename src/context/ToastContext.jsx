import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertTriangle, Info, X, PartyPopper } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
  celebrate: PartyPopper,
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
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex print:hidden flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-2 lg:right-auto lg:items-start" aria-live="polite">
          {toasts.map((t) => {
            const Icon = ICONS[t.type] || Info;
            return (
              <div
                key={t.id}
                className="animate-fadeIn pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl bg-ink py-3 pl-4 pr-2 text-page shadow-lift"
                role={t.type === 'error' ? 'alert' : 'status'}
              >
                {t.avatar || <Icon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />}
                <div className="min-w-0 flex-1 py-px [overflow-wrap:anywhere]">
                  <p className="text-base font-semibold leading-snug">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-[15px] leading-snug opacity-80">{t.description}</p>}
                  {t.action && (
                    <button
                      type="button"
                      onClick={() => { t.action.onClick(); dismiss(t.id); }}
                      className="mt-1 min-h-9 text-[15px] font-semibold underline underline-offset-4"
                    >
                      {t.action.label}
                    </button>
                  )}
                </div>
                <button type="button" onClick={() => dismiss(t.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg opacity-70 hover:opacity-100" aria-label="Dismiss notification">
                  <X size={18} />
                </button>
              </div>
            );
          })}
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
