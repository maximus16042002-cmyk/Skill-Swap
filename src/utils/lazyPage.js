import { lazy } from 'react';

/**
 * Every update gives the page files new names and removes the old ones, so a
 * tab that was open before the update asks for a file that is gone. Reloading
 * gets the new version, at the address the student was going to.
 *
 * Each version gets one reload, so it can never loop. If the new version can't
 * find the file either, the error page shows.
 */
const VERSION = import.meta.url; // the name of the built file, new in every update
const KEY = 'skillswap_reloaded_version';
let reloading = false;

const reloadOnce = () => {
  if (reloading) return true;
  if (!navigator.onLine) return false;
  try {
    if (sessionStorage.getItem(KEY) === VERSION) return false;
    sessionStorage.setItem(KEY, VERSION);
  } catch {
    return false; // with nowhere to remember it, it could reload for ever
  }
  reloading = true;
  window.location.reload();
  return true;
};

export const lazyPage = (load) => lazy(() => load().catch((error) => {
  if (reloadOnce()) return new Promise(() => {}); // keeps the current page up until the reload
  throw error;
}));
