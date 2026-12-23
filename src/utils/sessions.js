/**
 * Skill Swap - Session scheduling helpers (Sprint 9)
 * Pure helpers for venues, status metadata, calendar exports and grouping.
 */

import { safeUrl, toDate } from './format.js';

export const CAMPUS_VENUES = [
  'Central Library — Reading Hall',
  'Computer Science Lab (Block C)',
  'Seminar Hall 2',
  'College Cafeteria',
  'Quadrangle Lawn',
  'Media Studio (Journalism Block)',
  'Commerce Block — Room 204',
  'Auditorium Foyer',
];

export const SESSION_DURATIONS = [30, 45, 60, 90, 120];

export const getSessionEnd = (session) => {
  const start = toDate(session?.scheduledAt);
  if (!start) return null;
  return new Date(start.getTime() + (Number(session.durationMinutes) || 60) * 60000);
};

export const otherParticipantId = (record, myUid) =>
  (record?.participants || []).find((id) => id !== myUid) || null;

export const otherParticipantName = (record, myUid) => {
  const otherId = otherParticipantId(record, myUid);
  return (record?.participantNames || {})[otherId] || 'Your partner';
};

/** Has the session's start time passed? (completion is allowed after start) */
export const hasSessionStarted = (session, now = Date.now()) => {
  const start = toDate(session?.scheduledAt);
  return Boolean(start) && start.getTime() <= now;
};

/** Is it happening right now? */
export const isSessionOn = (session, now = Date.now()) =>
  hasSessionStarted(session, now) && now < getSessionEnd(session).getTime();

/** A suggested time that came and went without a yes. */
export const isUnanswered = (session, now = Date.now()) =>
  session?.status === 'proposed' && getSessionEnd(session)?.getTime() <= now;

/** Has this participant already pressed "Mark as done"? */
export const hasUserCompletedSession = (session, uid) =>
  Boolean(uid && Array.isArray(session?.completedBy) && session.completedBy.includes(uid));

/** Did the other participant already press "Mark as done"? */
export const hasPartnerCompletedSession = (session, uid) => {
  const partnerId = otherParticipantId(session, uid);
  return hasUserCompletedSession(session, partnerId);
};

/**
 * Splits sessions into the buckets the Sessions page renders.
 */
export const groupSessions = (sessions = [], myUid, now = Date.now()) => {
  const needsResponse = [];
  const onNow = [];
  const upcoming = [];
  const awaitingPartner = [];
  const toComplete = [];
  const past = [];

  sessions.forEach((s) => {
    const start = toDate(s.scheduledAt)?.getTime() || 0;
    if (s.status === 'proposed' && !isUnanswered(s, now)) {
      if (s.proposedTo === myUid) needsResponse.push(s);
      else awaitingPartner.push(s);
    } else if (s.status === 'confirmed') {
      if (start <= now) {
        if (hasUserCompletedSession(s, myUid)) awaitingPartner.push(s);
        else if (isSessionOn(s, now) && !s.completedBy?.length) onNow.push(s);
        else toComplete.push(s);
      } else {
        upcoming.push(s);
      }
    } else {
      past.push(s);
    }
  });

  const asc = (a, b) => (toDate(a.scheduledAt)?.getTime() || 0) - (toDate(b.scheduledAt)?.getTime() || 0);
  const desc = (a, b) => asc(b, a);
  needsResponse.sort(asc);
  onNow.sort(asc);
  upcoming.sort(asc);
  awaitingPartner.sort(asc);
  toComplete.sort(asc);
  past.sort(desc);

  return { needsResponse, onNow, upcoming, awaitingPartner, toComplete, past };
};

const pad = (n) => String(n).padStart(2, '0');

/** UTC timestamp in iCalendar basic format: 20261014T103000Z */
export const toIcsDate = (date) => {
  const d = toDate(date);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};

const escapeIcs = (text = '') => String(text).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

/**
 * Builds an RFC 5545 .ics file body for a session.
 */
export const buildIcs = (session, myUid, now = new Date()) => {
  const start = toDate(session.scheduledAt);
  const end = getSessionEnd(session);
  const partner = otherParticipantName(session, myUid);
  const location = session.mode === 'online' ? (session.meetingLink || 'Online') : (session.venue || 'On campus');
  const description = [
    `Skill Swap session with ${partner}.`,
    session.notes ? `Notes: ${session.notes}` : '',
    session.meetingLink ? `Join: ${session.meetingLink}` : '',
  ].filter(Boolean).join('\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Skill Swap//Skill Swap//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${session.id || 'session'}@skillswap.mcc`,
    `DTSTAMP:${toIcsDate(now)}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${escapeIcs(`Skill Swap: ${session.skill} with ${partner}`)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `LOCATION:${escapeIcs(location)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Skill Swap session starts in 30 minutes',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

export const googleCalendarUrl = (session, myUid) => {
  const start = toDate(session.scheduledAt);
  const end = getSessionEnd(session);
  const partner = otherParticipantName(session, myUid);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Skill Swap: ${session.skill} with ${partner}`,
    dates: `${toIcsDate(start)}/${toIcsDate(end)}`,
    details: `Skill Swap session with ${partner}.${session.notes ? `\n${session.notes}` : ''}`,
    location: session.mode === 'online' ? (session.meetingLink || 'Online') : (session.venue || 'On campus'),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

/**
 * Builds a 6x7 month grid (Monday-first) of Date objects for a calendar view.
 */
export const buildMonthGrid = (year, month) => {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
};

/** Default proposal time: next full hour at least 2 hours from now, as a datetime-local string. */
export const defaultProposalTime = (now = new Date()) => {
  const d = new Date(now.getTime() + 2 * 3600000);
  d.setMinutes(0, 0, 0);
  // Nobody wants to meet at midnight: outside 9 to 7, suggest the next morning.
  if (d.getHours() > 19) d.setDate(d.getDate() + 1);
  if (d.getHours() > 19 || d.getHours() < 9) d.setHours(10);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/**
 * Who teaches in this session: 'me', 'them', or null when we can't tell.
 * The swap request says it best; otherwise my own skill lists do.
 */
export const whoTeaches = (session, me, requests = []) => {
  const key = (s) => String(s || '').trim().toLowerCase();
  const has = (list) => (list || []).some((s) => key(s) === key(session?.skill));
  if (!session?.skill || !me) return null;
  const request = requests.find((r) => r.id === session.swapRequestId);
  if (request) {
    const iSent = request.senderId === me.uid;
    if (has(request.offeredSkills)) return iSent ? 'me' : 'them';
    if (has(request.requestedSkills)) return iSent ? 'them' : 'me';
  }
  if (has(me.skillsToLearn)) return 'them';
  return has(me.skillsToTeach) ? 'me' : null;
};

/** Only Jitsi Meet lets its calls run inside another page. */
export const isJitsiLink = (url) => /^https:\/\/meet\.jit\.si\//.test(String(url || ''));

/**
 * Where an online session happens: the link you agreed on, or a Jitsi room
 * named after the session and its swap request, so it's hard to guess.
 */
export const callLink = (session, myUid) => {
  const own = safeUrl(session?.meetingLink);
  if (own) return own;
  const clean = (value) => String(value || '').replace(/[^a-zA-Z0-9]/g, '');
  const room = `SkillSwap-MCC-${clean(session?.id)}-${(clean(session?.swapRequestId) || 'mcc').slice(-12)}`;
  const name = encodeURIComponent(session?.participantNames?.[myUid] || 'Student');
  return `https://meet.jit.si/${room}#config.startWithAudioMuted=false&config.prejoinPageEnabled=true&userInfo.displayName=${name}`;
};
