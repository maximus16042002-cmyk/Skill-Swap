/**
 * Skill Swap - Formatting helpers (dates, names, numbers)
 * Pure functions, safe to import from Node tests.
 */

/**
 * Converts Firestore Timestamps, ISO strings, epoch numbers and Dates to a Date.
 * @param {*} value
 * @returns {Date|null}
 */
export const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6));
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** @returns {number} epoch millis, or 0 when the value is not a date */
export const toMillis = (value) => toDate(value)?.getTime() || 0;

/**
 * "just now", "5m ago", "3h ago", "2d ago", or a short date for older values.
 */
export const timeAgo = (value, now = Date.now()) => {
  const d = toDate(value);
  if (!d) return '';
  const diff = Math.round((now - d.getTime()) / 1000);
  if (diff < 0) return timeUntil(value, now);
  if (diff < 45) return 'just now';
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))}m ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.round(diff / 86400)}d ago`;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

/**
 * "in 5m", "in 3h", "in 2d" for future dates.
 */
export const timeUntil = (value, now = Date.now()) => {
  const d = toDate(value);
  if (!d) return '';
  const diff = Math.round((d.getTime() - now) / 1000);
  if (diff <= 0) return 'now';
  if (diff < 3600) return `in ${Math.max(1, Math.round(diff / 60))}m`;
  if (diff < 86400) return `in ${Math.round(diff / 3600)}h`;
  return `in ${Math.round(diff / 86400)}d`;
};

export const isSameDay = (a, b) => {
  const da = toDate(a);
  const db = toDate(b);
  if (!da || !db) return false;
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
};

const shortDate = (d) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

/** "Today", "Yesterday", "Tomorrow" or "Mon, 14 Oct" */
export const dayLabel = (value, now = new Date()) => {
  const d = toDate(value);
  if (!d) return '';
  const today = new Date(now);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (isSameDay(d, today)) return 'Today';
  if (isSameDay(d, yesterday)) return 'Yesterday';
  if (isSameDay(d, tomorrow)) return 'Tomorrow';
  return shortDate(d);
};

export const formatTime = (value) => {
  const d = toDate(value);
  if (!d) return '';
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};

export const formatDuration = (minutes) => {
  const m = Number(minutes) || 0;
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
};

/** "Ananya Sharma" -> "AS" */
export const getInitials = (name = '') => {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
};

export const firstName = (name = '') => String(name).trim().split(/\s+/)[0] || 'there';

/** "BCA (Bachelor of Computer Applications)" -> "BCA" */
export const shortCourse = (course = '') => String(course).split('(')[0].trim() || course;

export const pluralize = (count, singular, plural = `${singular}s`) => `${count} ${count === 1 ? singular : plural}`;

/** 1st, 2nd, 3rd, 11th */
export const ordinal = (n) => `${n}${{ one: 'st', two: 'nd', few: 'rd' }[new Intl.PluralRules('en', { type: 'ordinal' }).select(n)] || 'th'}`;

export const compactNumber = (n) => {
  const value = Number(n) || 0;
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return String(value);
};

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Validates that an external link uses http: or https: protocol only,
 * preventing javascript:/data:/vbscript: XSS vectors in href attributes.
 * @param {string} url
 * @returns {string|null}
 */
export const safeUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
};

/** "Figma", "Figma and Python", "Figma, Python and SQL", "Figma, Python and 3 more" */
export const joinWords = (words = [], max = Infinity) => {
  const rest = words.length - max;
  const shown = rest > 0 ? [...words.slice(0, max), `${rest} more`] : words;
  return shown.length < 2 ? shown.join('') : `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`;
};

/** "45 minutes", "1 hour", "1 hour 30 minutes" */
export const formatLength = (minutes) => {
  const m = Number(minutes) || 0;
  const hours = Math.floor(m / 60);
  const rest = m % 60;
  return [hours && pluralize(hours, 'hour'), (rest || !hours) && pluralize(rest, 'minute')].filter(Boolean).join(' ');
};

/** Mid-sentence it's "tomorrow", but still "Thu, Dec 31". */
export const inSentence = (when) => String(when).replace(/^(Today|Tomorrow|Yesterday)\b/, (word) => word.toLowerCase());

/** "Thu, Dec 24 at 4:30 pm", for text that's saved and read on another day. */
export const dateAndTime = (value) => `${shortDate(toDate(value))} at ${formatTime(value)}`;

/** "Tomorrow at 4:30 pm" */
export const dayAndTime = (value) => (toDate(value) ? `${dayLabel(value)} at ${formatTime(value)}` : '');
