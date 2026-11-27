/**
 * AppDataContext — one real-time subscription per collection, shared by every
 * page (Sprint 9–10). Pages read derived state from here instead of each
 * opening their own listeners, so counts in the sidebar, dashboard and pages
 * always agree and update live.
 */
import React, { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { subscribeToSwapRequests, subscribeToStudents } from '../services/firestoreService';
import { subscribeToConversations, isConversationUnread } from '../services/chatService';
import { subscribeToSessions } from '../services/sessionService';
import { subscribeToReviews } from '../services/reviewService';
import { subscribeToNotifications } from '../services/notificationService';
import { subscribeToAnnouncements } from '../services/announcementService';
import { aggregateRatings, indexReviews, computeXp, getLevelInfo, buildAchievementContext, evaluateAchievements } from '../utils/gamification';
import { groupSessions } from '../utils/sessions';
import { toMillis } from '../utils/format';
import { celebrate } from '../utils/celebrate';
import { readPreference } from '../utils/preferences';

const AppDataContext = createContext(null);

const EMPTY = [];

export const AppDataProvider = ({ children }) => {
  const { currentUser, userProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const uid = currentUser?.uid;

  const [requests, setRequests] = useState(EMPTY);
  const [conversations, setConversations] = useState(EMPTY);
  const [sessions, setSessions] = useState(EMPTY);
  const [reviews, setReviews] = useState(EMPTY);
  const [notifications, setNotifications] = useState(EMPTY);
  const [announcements, setAnnouncements] = useState(EMPTY);
  const [students, setStudents] = useState(EMPTY);
  const [ready, setReady] = useState({ requests: false, conversations: false, sessions: false, reviews: false, students: false, notifications: false });
  const [errors, setErrors] = useState({});

  // Tick every 60 s so sessions move from "upcoming" to "ready to complete"
  // live as their start time passes, without needing a page refresh.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const markReady = (key) => setReady((r) => (r[key] ? r : { ...r, [key]: true }));
  // 'synced' = data confirmed by the server (not just the offline cache).
  const [synced, setSynced] = useState({});
  const markSynced = (key, meta) => {
    if (meta && meta.fromCache) return;
    setSynced((s) => (s[key] ? s : { ...s, [key]: true }));
  };
  const fail = (key) => (err) => {
    console.warn(`Live ${key} unavailable:`, err?.message);
    setErrors((e) => ({ ...e, [key]: err?.message || 'Unavailable' }));
    markReady(key);
  };

  useEffect(() => {
    if (!uid) {
      setRequests(EMPTY);
      setConversations(EMPTY);
      setSessions(EMPTY);
      setNotifications(EMPTY);
      setReady({ requests: false, conversations: false, sessions: false, reviews: false, students: false, notifications: false });
      return undefined;
    }
    setErrors({});
    setSynced({});
    const unsubs = [
      subscribeToSwapRequests(uid, (d, meta) => { setRequests(d); markReady('requests'); markSynced('requests', meta); }, fail('requests')),
      subscribeToConversations(uid, (d, meta) => { setConversations(d); markReady('conversations'); markSynced('conversations', meta); }, fail('conversations')),
      subscribeToSessions(uid, (d, meta) => { setSessions(d); markReady('sessions'); markSynced('sessions', meta); }, fail('sessions')),
      subscribeToReviews((d, meta) => { setReviews(d); markReady('reviews'); markSynced('reviews', meta); }, fail('reviews')),
      subscribeToNotifications(uid, (d) => { setNotifications(d); markReady('notifications'); }, fail('notifications')),
      subscribeToAnnouncements(setAnnouncements, () => setAnnouncements(EMPTY)),
      subscribeToStudents(uid, (d) => { setStudents(d); markReady('students'); }, fail('students')),
    ];
    return () => unsubs.forEach((u) => u && u());
  }, [uid]);

  // ---------------------------------------------------------------
  // Live toasts for brand-new notifications (not the initial backlog)
  // ---------------------------------------------------------------
  const seenNotifications = useRef(null);
  useEffect(() => {
    if (!ready.notifications) return;
    if (seenNotifications.current === null) {
      seenNotifications.current = new Set(notifications.map((n) => n.id));
      return;
    }
    const fresh = notifications.filter((n) => !seenNotifications.current.has(n.id) && !n.read);
    notifications.forEach((n) => seenNotifications.current.add(n.id));
    fresh.slice(0, 3).forEach((n) => {
      toast.info(n.title, { description: n.body, action: n.link ? { label: 'Open', onClick: () => navigate(n.link) } : undefined });
      if (readPreference('desktopNotifications', false) && typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
        try {
          new Notification(n.title, { body: n.body, icon: '/icons/icon-192.png', tag: n.id });
        } catch (e) {
          // Some browsers require a service worker for notifications
        }
      }
    });
  }, [notifications, ready.notifications, toast, navigate]);

  useEffect(() => {
    seenNotifications.current = null;
  }, [uid]);

  // ---------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------
  const derived = useMemo(() => {
    const me = userProfile ? { ...userProfile, uid: uid || userProfile.uid } : null;
    const ratings = aggregateRatings(reviews);
    const reviewIndex = indexReviews(reviews);
    const myReviewsReceived = reviewIndex.received.get(uid) || EMPTY;
    const myReviewsGiven = reviewIndex.given.get(uid) || EMPTY;
    const reviewedSessionIds = new Set(myReviewsGiven.map((r) => r.sessionId));

    const incoming = requests.filter((r) => r.receiverId === uid);
    const sent = requests.filter((r) => r.senderId === uid);
    const pendingIncoming = incoming.filter((r) => r.status === 'pending');
    const acceptedSwaps = requests.filter((r) => r.status === 'accepted');

    const unreadConversations = conversations.filter((c) => isConversationUnread(c, uid));
    const sessionGroups = groupSessions(sessions, uid, now);
    const sessionsToReview = sessionGroups.past.filter((s) => s.status === 'completed' && !reviewedSessionIds.has(s.id));
    const sessionsNeedingAction = sessionGroups.needsResponse.length + sessionGroups.toComplete.length + sessionsToReview.length;
    const nextSession = sessionGroups.upcoming[0] || null;

    const xp = computeXp(me, myReviewsReceived, myReviewsGiven);
    const levelInfo = getLevelInfo(xp.total);
    const achievements = evaluateAchievements(buildAchievementContext({
      profile: me,
      reviewsReceived: myReviewsReceived,
      reviewsGiven: myReviewsGiven,
      requests,
      sessions,
      conversations,
    }));

    const peers = students.filter((s) => s.uid !== uid);
    const unreadNotifications = notifications.filter((n) => !n.read);

    const xpByUid = new Map();
    students.forEach((s) => {
      xpByUid.set(s.uid, computeXp(s, reviewIndex.received.get(s.uid) || EMPTY, reviewIndex.given.get(s.uid) || EMPTY).total);
    });

    return {
      me,
      ratings,
      reviewIndex,
      myReviewsReceived,
      myReviewsGiven,
      myRating: ratings.get(uid) || null,
      reviewedSessionIds,
      incoming,
      sent,
      pendingIncoming,
      acceptedSwaps,
      unreadConversations,
      sessionGroups,
      sessionsToReview,
      sessionsNeedingAction,
      nextSession,
      xp,
      levelInfo,
      achievements,
      peers,
      xpByUid,
      unreadNotifications,
      badgeCounts: {
        requests: pendingIncoming.length,
        messages: unreadConversations.length,
        sessions: sessionsNeedingAction,
        notifications: unreadNotifications.length,
      },
    };
  }, [uid, userProfile, requests, conversations, sessions, reviews, students, notifications, now]);

  // ---------------------------------------------------------------
  // Achievement unlock celebrations
  // ---------------------------------------------------------------
  // Badges depend on the profile too, so wait for it; otherwise profile-based
  // badges look "newly unlocked" a moment after login and fire false confetti.
  const profileReady = Boolean(userProfile && userProfile.uid === uid);
  const allReady = synced.requests && synced.sessions && synced.reviews && synced.conversations && profileReady;
  useEffect(() => {
    if (!uid || !allReady) return;
    const key = `skillswap_badges_${uid}`;
    const unlocked = derived.achievements.filter((a) => a.unlocked).map((a) => a.id);
    let previous = null;
    try {
      previous = JSON.parse(localStorage.getItem(key) || 'null');
    } catch (e) {
      previous = null;
    }
    if (previous) {
      const fresh = derived.achievements.filter((a) => a.unlocked && !previous.includes(a.id));
      if (fresh.length) {
        celebrate('big');
        fresh.slice(0, 2).forEach((a) => toast.celebrate(`Badge unlocked: ${a.name}`, {
          description: a.description,
          action: { label: 'View achievements', onClick: () => navigate('/achievements') },
        }));
      }
    }
    try {
      localStorage.setItem(key, JSON.stringify(unlocked));
    } catch (e) {
      // ignore
    }
  }, [uid, allReady, derived.achievements, toast, navigate]);

  const findRequestWith = (otherUid) =>
    requests
      .filter((r) => (r.senderId === otherUid && r.receiverId === uid) || (r.receiverId === otherUid && r.senderId === uid))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))[0] || null;

  const value = {
    uid,
    requests,
    conversations,
    sessions,
    reviews,
    notifications,
    announcements,
    students,
    ready,
    errors,
    findRequestWith,
    ...derived,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export const useAppData = () => {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
};
