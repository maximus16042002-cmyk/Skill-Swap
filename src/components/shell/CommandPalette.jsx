import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, CornerDownLeft, Moon, Sun, LogOut, CalendarPlus, UserPen, Sparkles, ArrowRight } from 'lucide-react';
import { ALL_NAV_ITEMS, ADMIN_NAV_ITEM } from '../../layouts/navigation';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../ui/Avatar';
import { Kbd } from '../ui/primitives';
import { shortCourse } from '../../utils/format';

/**
 * Ctrl/⌘ + K launcher: jump to pages, find students by name or skill, run actions.
 */
const CommandPalette = ({ open, onClose, onSignOut }) => {
  const navigate = useNavigate();
  const { peers } = useAppData();
  const { isAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    const pages = [...ALL_NAV_ITEMS, ...(isAdmin ? [ADMIN_NAV_ITEM] : [])]
      .filter((p) => !query || p.name.toLowerCase().includes(query) || p.keywords?.includes(query))
      .map((p) => ({ type: 'Pages', id: `page-${p.path}`, label: p.name, icon: p.icon, run: () => navigate(p.path) }));

    const actions = [
      { label: isDark ? 'Switch to light mode' : 'Switch to dark mode', icon: isDark ? Sun : Moon, run: toggleTheme, keywords: 'theme dark light appearance' },
      { label: 'Schedule a session', icon: CalendarPlus, run: () => navigate('/sessions?new=1'), keywords: 'new session calendar book' },
      { label: 'Edit my profile', icon: UserPen, run: () => navigate('/profile'), keywords: 'skills bio availability' },
      { label: 'Find my best matches', icon: Sparkles, run: () => navigate('/discover?match=two-way'), keywords: 'match recommend' },
      { label: 'Sign out', icon: LogOut, run: onSignOut, keywords: 'logout log out exit' },
    ]
      .filter((a) => !query || a.label.toLowerCase().includes(query) || a.keywords.includes(query))
      .map((a, i) => ({ type: 'Actions', id: `action-${i}`, ...a }));

    const people = query
      ? peers
        .filter((s) =>
          s.fullName?.toLowerCase().includes(query) ||
          (s.skillsToTeach || []).some((sk) => sk.toLowerCase().includes(query)) ||
          s.course?.toLowerCase().includes(query))
        .slice(0, 6)
        .map((s) => {
          const skill = (s.skillsToTeach || []).find((sk) => sk.toLowerCase().includes(query));
          return {
            type: 'Students',
            id: `student-${s.uid}`,
            label: s.fullName,
            hint: skill ? `Teaches ${skill}` : shortCourse(s.course),
            student: s,
            run: () => navigate(`/student/${s.uid}`),
          };
        })
      : [];

    return [...people, ...pages, ...actions];
  }, [q, peers, isAdmin, isDark, toggleTheme, navigate, onSignOut]);

  useEffect(() => {
    setActive(0);
  }, [q]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (item) => {
    onClose();
    setTimeout(() => item.run(), 10);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      run(results[active]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  let lastType = null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]" onKeyDown={onKeyDown}>
          <motion.div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 450, damping: 34 }}
            className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 dark:border-white/[0.06]">
              <Search size={18} className="text-slate-400" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search students, skills, pages or actions…"
                className="h-14 flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-white"
                aria-label="Search"
              />
              <Kbd>Esc</Kbd>
            </div>
            <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && (
                <p className="px-4 py-10 text-center text-sm text-slate-500">No results for “{q}”. Try a skill like “Python” or “Figma”.</p>
              )}
              {results.map((item, i) => {
                const header = item.type !== lastType ? item.type : null;
                lastType = item.type;
                const Icon = item.icon;
                return (
                  <React.Fragment key={item.id}>
                    {header && <p className="px-3 pb-1 pt-3 text-[10px] font-black uppercase tracking-widest text-slate-400">{header}</p>}
                    <button
                      type="button"
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => run(item)}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${i === active ? 'bg-brand-50 dark:bg-brand-500/15' : ''}`}
                    >
                      {item.student ? (
                        <Avatar name={item.student.fullName} uid={item.student.uid} avatarId={item.student.avatar} size="sm" />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                          {Icon && <Icon size={16} />}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{item.label}</span>
                        {item.hint && <span className="block truncate text-xs text-slate-500">{item.hint}</span>}
                      </span>
                      {i === active ? <CornerDownLeft size={14} className="text-brand-500" /> : <ArrowRight size={14} className="text-slate-300 dark:text-slate-600" />}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400 dark:border-white/[0.06]">
              <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate <Kbd>↵</Kbd> open</span>
              <span>Skill Swap · Mount Carmel College</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default CommandPalette;
