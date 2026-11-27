import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, ChevronRight, Database } from 'lucide-react';
import Avatar from '../ui/Avatar';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, DEMO_ADMIN } from '../../utils/demoAccounts';

/**
 * Checks that the local Auth + Firestore emulators are reachable.
 * @returns {{ status: 'checking'|'online'|'offline', recheck: () => void }}
 */
const useEmulatorStatus = () => {
  const [status, setStatus] = useState('checking');

  const recheck = useCallback(async () => {
    setStatus('checking');
    const ping = (url) => fetch(url, { mode: 'no-cors', cache: 'no-store' });
    try {
      await Promise.all([ping('http://127.0.0.1:9099/'), ping('http://127.0.0.1:8080/')]);
      setStatus('online');
    } catch (err) {
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    recheck();
    const id = setInterval(recheck, 8000);
    return () => clearInterval(id);
  }, [recheck]);

  return { status, recheck };
};

/**
 * Shown on the login page in emulator mode only: database status and
 * one-click sign-in for every seeded demo account.
 */
const DemoModePanel = ({ onSignIn, busyEmail }) => {
  const { status, recheck } = useEmulatorStatus();
  const offline = status === 'offline';

  return (
    <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-500/20 dark:bg-violet-500/[0.07]">
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
          <Database size={13} /> Demo mode accounts
        </p>
        <button type="button" onClick={recheck} className="flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-[11px] font-bold" title="Check again">
          <span className={`h-2 w-2 rounded-full ${status === 'online' ? 'bg-emerald-500' : status === 'offline' ? 'bg-rose-500' : 'animate-pulse bg-amber-400'}`} />
          <span className={status === 'online' ? 'text-emerald-700 dark:text-emerald-300' : status === 'offline' ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'}>
            {status === 'online' ? 'Database running' : status === 'offline' ? 'Database not running' : 'Checking…'}
          </span>
          <RefreshCw size={11} className={`text-slate-400 ${status === 'checking' ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {offline && (
        <p className="mb-2.5 rounded-xl bg-rose-100 px-3 py-2 text-xs font-semibold leading-relaxed text-rose-800 dark:bg-rose-500/15 dark:text-rose-200" role="alert">
          The local demo database isn’t running, so nobody can sign in. Double-click <strong>start-demo.bat</strong> in the project folder (or run <code>npm run emulators</code>), then wait for “All emulators ready”.
        </p>
      )}

      <ul className="space-y-1">
        {DEMO_ACCOUNTS.map((a) => (
          <li key={a.email}>
            <button
              type="button"
              disabled={offline || Boolean(busyEmail)}
              onClick={() => onSignIn(a.email, DEMO_PASSWORD)}
              className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-white disabled:opacity-50 dark:hover:bg-white/[0.06]"
            >
              <Avatar name={a.name} uid={a.email} avatarId={a.avatar} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-slate-800 dark:text-slate-100">{a.name}</span>
                <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{a.hint}</span>
              </span>
              <span className="text-[11px] font-bold text-violet-600 opacity-0 transition group-hover:opacity-100 dark:text-violet-300">
                {busyEmail === a.email ? 'Signing in…' : 'Sign in'}
              </span>
              <ChevronRight size={14} className="text-slate-400" />
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            disabled={offline || Boolean(busyEmail)}
            onClick={() => onSignIn(DEMO_ADMIN.email, DEMO_ADMIN.password)}
            className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-white disabled:opacity-50 dark:hover:bg-white/[0.06]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white"><ShieldCheck size={15} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">Administrator</span>
              <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">Live analytics, moderation & announcements</span>
            </span>
            <span className="text-[11px] font-bold text-violet-600 opacity-0 transition group-hover:opacity-100 dark:text-violet-300">
              {busyEmail === DEMO_ADMIN.email ? 'Signing in…' : 'Sign in'}
            </span>
            <ChevronRight size={14} className="text-slate-400" />
          </button>
        </li>
      </ul>
      <p className="mt-2 px-1 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
        Demo accounts live on this computer only (password <code>{DEMO_PASSWORD}</code>). Nothing here is saved to your Firebase project, and it’s wiped when the demo closes. For your real account, run <strong>start-live.bat</strong>.
      </p>
    </div>
  );
};

export default DemoModePanel;
