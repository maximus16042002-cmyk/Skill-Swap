import React, { useCallback, useEffect, useState } from 'react';
import Avatar from '../ui/Avatar';
import { Alert } from '../ui/primitives';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, DEMO_ADMIN } from '../../utils/demoAccounts';

/**
 * Checks that the local Auth + Firestore emulators are reachable.
 * @returns {{ status: 'checking'|'online'|'offline', recheck: () => void }}
 */
const useEmulatorStatus = () => {
  const [status, setStatus] = useState('checking');

  const recheck = useCallback(async () => {
    const ping = (url) => fetch(url, { mode: 'no-cors', cache: 'no-store' });
    try {
      await Promise.all([ping('http://127.0.0.1:9099/'), ping('http://127.0.0.1:8080/')]);
      setStatus('online');
    } catch {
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

const Account = ({ name, hint, avatar, busy, disabled, onClick }) => (
  <li className="border-b border-line">
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex min-h-16 w-full items-center gap-3 py-2.5 text-left disabled:opacity-50"
    >
      <Avatar name={name} uid={name} avatarId={avatar} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold leading-snug group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{name}</span>
        <span className="block text-base leading-snug text-muted">{hint}</span>
      </span>
      {busy && <span className="shrink-0 text-base text-muted">Signing in…</span>}
    </button>
  </li>
);

/**
 * Shown on the login page in emulator mode only: whether the local database is
 * running, and one-click sign-in for every seeded demo account.
 */
const DemoModePanel = ({ onSignIn, busyEmail }) => {
  const { status, recheck } = useEmulatorStatus();
  const offline = status === 'offline';
  const disabled = offline || Boolean(busyEmail);

  return (
    <section aria-labelledby="demo-accounts" className="w-full max-w-[34rem]">
      <h2 id="demo-accounts" className="text-2xl font-bold">Or look around as a demo student</h2>
      <p className="mt-1.5 text-base text-muted">
        These accounts are on this computer only. Nothing here reaches the live site. To use your own account, run <strong className="font-semibold text-ink">start-live.bat</strong>.
      </p>
      {offline && (
        <Alert tone="bad" title="The demo database isn’t running" className="mt-4">
          Open <strong>start-demo.bat</strong> in the project folder and wait for “All emulators ready”.{' '}
          <button type="button" onClick={recheck} className="font-semibold underline underline-offset-4">Check again</button>
        </Alert>
      )}
      <ul className="mt-4 border-t border-line">
        {DEMO_ACCOUNTS.map((a) => (
          <Account key={a.email} name={a.name} hint={a.hint} avatar={a.avatar} busy={busyEmail === a.email} disabled={disabled} onClick={() => onSignIn(a.email, DEMO_PASSWORD)} />
        ))}
        <Account name="Administrator" hint="Accounts, reviews and announcements" busy={busyEmail === DEMO_ADMIN.email} disabled={disabled} onClick={() => onSignIn(DEMO_ADMIN.email, DEMO_ADMIN.password)} />
      </ul>
    </section>
  );
};

export default DemoModePanel;
