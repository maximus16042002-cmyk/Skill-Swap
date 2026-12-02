import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Video, Clock, CalendarPlus, Check, X, MessageCircle, Star, Download, ExternalLink, PartyPopper, Ban, Hourglass, FastForward } from 'lucide-react';
import Avatar from '../ui/Avatar';
import Menu, { MenuItem } from '../ui/Menu';
import { Pill } from '../ui/primitives';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { updateSessionStatus } from '../../services/sessionService';
import { canSkipTime, skipSessionToStart } from '../../services/demoService';
import { SESSION_STATUS_META, otherParticipantId, otherParticipantName, hasSessionStarted, hasUserCompletedSession, hasPartnerCompletedSession, buildIcs, googleCalendarUrl } from '../../utils/sessions';
import { toDate, formatTime, formatDuration, timeUntil, firstName, safeUrl } from '../../utils/format';
import { celebrate } from '../../utils/celebrate';
import VirtualStudyRoomModal from './VirtualStudyRoomModal';

const downloadIcs = (session, uid) => {
  const blob = new Blob([buildIcs(session, uid)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `skill-swap-${String(session.skill).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const ActionButton = ({ onClick, children, variant = 'default', busy, icon: Icon }) => {
  const styles = {
    default: 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.05]',
    primary: 'bg-brand-600 text-white hover:bg-brand-500 shadow-glow-brand',
    success: 'bg-emerald-600 text-white hover:bg-emerald-500',
    gold: 'bg-gradient-to-r from-amber-400 to-gold-500 text-slate-950 hover:from-amber-300',
    danger: 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10',
  };
  return (
    <button type="button" onClick={onClick} disabled={busy} className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${styles[variant]}`}>
      {Icon && <Icon size={14} />} {children}
    </button>
  );
};

const SessionCard = ({ session, onReview, compact = false, index = 0 }) => {
  const { uid, me, reviewedSessionIds, students } = useAppData();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);

  const start = toDate(session.scheduledAt);
  const partnerId = otherParticipantId(session, uid);
  const partnerName = otherParticipantName(session, uid);
  const partner = students.find((s) => s.uid === partnerId);
  const meta = SESSION_STATUS_META[session.status] || SESSION_STATUS_META.proposed;
  const started = hasSessionStarted(session);
  const isInvitee = session.proposedTo === uid;
  const reviewed = reviewedSessionIds.has(session.id);
  const iCompleted = hasUserCompletedSession(session, uid);
  const partnerCompleted = hasPartnerCompletedSession(session, uid);

  const skipTime = async () => {
    setBusy(true);
    try {
      await skipSessionToStart(session.id);
      toast.success('Skipped ahead: the session has started.', {
        description: 'Demo only. Both students can now press Session complete.',
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const act = async (status, message) => {
    setBusy(true);
    try {
      const updated = await updateSessionStatus(session.id, status, { uid, fullName: me?.fullName });
      if (status === 'completed') {
        if (updated?.status === 'completed') {
          celebrate('big');
          toast.celebrate('Session complete! 🎉', {
            description: 'Both of you confirmed! Leave a review to earn XP and help your partner.',
            action: onReview ? { label: 'Write review', onClick: () => onReview({ ...session, ...updated, status: 'completed' }) } : undefined,
          });
        } else {
          toast.success(`Marked complete (1/2) — waiting for ${firstName(partnerName)} to confirm.`);
        }
      } else {
        toast.success(message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const tone = {
    amber: 'from-amber-400 to-orange-500',
    emerald: 'from-emerald-400 to-teal-500',
    rose: 'from-rose-400 to-carmel-600',
    slate: 'from-slate-300 to-slate-500',
    brand: 'from-brand-400 to-violet-500',
  }[meta.tone];

  const dimmed = ['declined', 'cancelled'].includes(session.status);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04 }}
      className={`surface relative flex gap-4 overflow-hidden ${compact ? 'p-4' : 'p-5'} ${dimmed ? 'opacity-70' : ''}`}
    >
      <div className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${tone}`} />

      {/* Date block */}
      <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 py-2 dark:border-white/[0.08] dark:bg-white/[0.03]">
        <span className="text-[10px] font-black uppercase tracking-wider text-carmel-600 dark:text-carmel-400">{start?.toLocaleDateString(undefined, { month: 'short' })}</span>
        <span className="text-2xl font-black leading-none tabular-nums text-slate-900 dark:text-white">{start?.getDate()}</span>
        <span className="text-[10px] font-bold text-slate-500">{start?.toLocaleDateString(undefined, { weekday: 'short' })}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-black text-slate-900 dark:text-white">{session.skill}</h3>
            <Link to={`/student/${partnerId}`} className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">
              <Avatar name={partnerName} uid={partnerId} avatarId={partner?.avatar} size="xs" /> with {partnerName}
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            {session.status === 'confirmed' && !started && <Pill tone="brand">{timeUntil(start)}</Pill>}
            {session.status === 'confirmed' && iCompleted && !partnerCompleted ? (
              <Pill tone="amber" dot>Waiting for {firstName(partnerName)} (1/2)</Pill>
            ) : session.status === 'confirmed' && partnerCompleted && !iCompleted ? (
              <Pill tone="gold" dot>{firstName(partnerName)} marked complete (1/2)</Pill>
            ) : (
              <Pill tone={meta.tone} dot>{session.status === 'proposed' && !isInvitee ? `Waiting for ${firstName(partnerName)}` : meta.label}</Pill>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5"><Clock size={13} /> {formatTime(start)} · {formatDuration(session.durationMinutes)}</span>
          <span className="flex min-w-0 items-center gap-1.5">
            {session.mode === 'online' ? <Video size={13} /> : <MapPin size={13} />}
            {session.mode === 'online' && safeUrl(session.meetingLink) ? (
              <a href={safeUrl(session.meetingLink)} target="_blank" rel="noopener noreferrer" className="truncate text-brand-600 hover:underline dark:text-brand-400">Join call</a>
            ) : (
              <span className="truncate">{session.venue}</span>
            )}
          </span>
        </div>

        {session.notes && !compact && <p className="mt-2.5 line-clamp-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-white/[0.03] dark:text-slate-300">“{session.notes}”</p>}

        {/* Actions */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {session.status === 'proposed' && isInvitee && (
            <>
              <ActionButton variant="success" icon={Check} busy={busy} onClick={() => act('confirmed', 'Session confirmed — added to your upcoming list.')}>Confirm</ActionButton>
              <ActionButton icon={X} busy={busy} onClick={() => act('declined', 'Session declined.')}>Decline</ActionButton>
            </>
          )}
          {session.status === 'proposed' && !isInvitee && (
            <ActionButton variant="danger" icon={Ban} busy={busy} onClick={() => act('cancelled', 'Proposal withdrawn.')}>Withdraw</ActionButton>
          )}
          {session.status === 'confirmed' && started && !iCompleted && (
            <ActionButton variant="gold" icon={PartyPopper} busy={busy} onClick={() => act('completed')}>
              {partnerCompleted ? 'Session complete (Approve 2/2)' : 'Session complete'}
            </ActionButton>
          )}
          {session.status === 'confirmed' && started && iCompleted && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              <Check size={14} /> Marked complete (1/2) · Waiting for {firstName(partnerName)}
            </span>
          )}
          {session.status === 'confirmed' && !started && (
            <span
              className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-bold text-slate-500 dark:border-white/15 dark:text-slate-400"
              title="Both students press Session complete once the session has started"
            >
              <Hourglass size={14} /> Session complete unlocks at {formatTime(start)}
            </span>
          )}
          {session.status === 'confirmed' && !started && canSkipTime && (
            <button
              type="button"
              onClick={skipTime}
              disabled={busy}
              title="Demo mode only: moves this session's start to now so it can be completed"
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-violet-500 disabled:opacity-50"
            >
              <FastForward size={14} /> Skip to start
              <span className="rounded-md bg-white/20 px-1.5 py-px text-[9px] font-black uppercase tracking-wider">Demo</span>
            </button>
          )}
          {session.status === 'confirmed' && (
            <>
              {session.mode === 'online' && (
                <ActionButton variant="primary" icon={Video} onClick={() => setRoomOpen(true)}>
                  Virtual Study Room
                </ActionButton>
              )}
              <Menu
                align="left"
                trigger={({ toggle }) => <ActionButton icon={CalendarPlus} onClick={toggle}>Add to calendar</ActionButton>}
              >
                <MenuItem icon={ExternalLink} onClick={() => window.open(googleCalendarUrl(session, uid), '_blank', 'noopener')}>Google Calendar</MenuItem>
                <MenuItem icon={Download} onClick={() => downloadIcs(session, uid)}>Download .ics (Outlook, Apple)</MenuItem>
              </Menu>
              {!iCompleted && !partnerCompleted && (
                <ActionButton variant="danger" icon={Ban} busy={busy} onClick={() => act('cancelled', 'Session cancelled.')}>Cancel</ActionButton>
              )}
            </>
          )}
          {session.status === 'completed' && !reviewed && onReview && (
            <ActionButton variant="gold" icon={Star} onClick={() => onReview(session)}>Leave a review</ActionButton>
          )}
          {session.status === 'completed' && reviewed && (
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400"><Check size={14} /> Reviewed</span>
          )}
          {!dimmed && (
            <Link to={`/messages/${session.swapRequestId}`} className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-white/[0.05] dark:hover:text-white">
              <MessageCircle size={14} /> Chat
            </Link>
          )}
        </div>
      </div>
      <VirtualStudyRoomModal
        isOpen={roomOpen}
        onClose={() => setRoomOpen(false)}
        session={session}
        currentUserId={uid}
      />
    </motion.article>
  );
};

export default SessionCard;
