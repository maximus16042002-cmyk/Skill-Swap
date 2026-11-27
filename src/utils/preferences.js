/**
 * Per-device UI preferences (theme mode, desktop notifications, discover view).
 * Stored in localStorage; every access is guarded because storage can be
 * unavailable (private mode, blocked site data).
 */
const KEY = 'skillswap_prefs_v1';

const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
};

export const readPreference = (name, fallback) => {
  const all = readAll();
  return name in all ? all[name] : fallback;
};

export const writePreference = (name, value) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [name]: value }));
  } catch (e) {
    // ignore
  }
};
