import { lazy } from 'react';

/**
 * Every update gives the page files new names and removes the old ones, so a
 * tab that was open before the update asks for a file that is gone. Reloading
 * gets the new version, at the address the student was going to.
 *
 * A file can also fail without an update: the connection drops, or the student
 * is already leaving, and Firefox and Safari cancel what is still loading. A
 * reload would then bring them back, so ask the server for its version first,
 * and never reload on the way out.
 */
const VERSION = new URL(import.meta.url).pathname; // the built file, named in the page and new in every update
const KEY = 'skillswap_reloaded_version';
const seconds = (n) => new Promise((done) => { setTimeout(done, n * 1000); });
let reloading = null;

const serverIsNewer = async () => {
  const page = await fetch('/', { cache: 'no-store' });
  return page.ok && !(await page.text()).includes(VERSION);
};

const reloadIfUpdated = async (isLeaving) => {
  try {
    const updated = await Promise.race([serverIsNewer(), seconds(5)]);
    if (updated && !isLeaving() && sessionStorage.getItem(KEY) !== VERSION) {
      sessionStorage.setItem(KEY, VERSION); // once per version, so it can never loop
      reloading = seconds(10).then(() => { reloading = null; });
      window.location.reload();
    }
  } catch {
    // No connection, or nowhere to remember the reload: the error page shows
  }
};

export const lazyPage = (load) => lazy(async () => {
  let leaving = false;
  const leave = () => { leaving = true; };
  window.addEventListener('beforeunload', leave);
  try {
    return await load();
  } catch (error) {
    if (!leaving) await reloadIfUpdated(() => leaving);
    // Keep the current page up while the next one is on its way. If it never comes, show the error page.
    await (leaving ? seconds(10) : reloading);
    throw error;
  } finally {
    window.removeEventListener('beforeunload', leave);
  }
});
