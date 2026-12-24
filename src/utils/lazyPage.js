import { lazy } from 'react';

/**
 * Every update gives the page files new names and removes the old ones, so a
 * tab that was open before the update asks for a file that is gone. Reloading
 * gets the new version, at the address the student was going to.
 *
 * A file can also fail without an update: the connection drops, or the student
 * is already leaving, and Firefox and Safari cancel what is still loading. A
 * reload would then bring them back, so ask the server for its version first.
 */
const VERSION = new URL(import.meta.url).pathname; // the built file, named in the page and new in every update
const KEY = 'skillswap_reloaded_version';
let reloading = false;

const reloadIfUpdated = async () => {
  try {
    const page = await fetch('/', { cache: 'no-store' });
    const updated = page.ok && !(await page.text()).includes(VERSION);
    if (updated && !reloading && sessionStorage.getItem(KEY) !== VERSION) {
      sessionStorage.setItem(KEY, VERSION); // once per version, so it can never loop
      reloading = true;
      window.location.reload();
    }
  } catch {
    // No connection, or nowhere to remember the reload: the error page shows
  }
  return reloading;
};

export const lazyPage = (load) => lazy(() => load().catch(async (error) => {
  if (await reloadIfUpdated()) return new Promise(() => {}); // keeps the current page up until the reload
  throw error;
}));
