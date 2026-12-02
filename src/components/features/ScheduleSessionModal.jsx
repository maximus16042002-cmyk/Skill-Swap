import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, MapPin, Video, Clock, Info } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import Avatar from '../ui/Avatar';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { proposeSession } from '../../services/sessionService';
import { CAMPUS_VENUES, SESSION_DURATIONS, defaultProposalTime } from '../../utils/sessions';
import { formatDuration, firstName } from '../../utils/format';

const generateSecureRoomLink = () => {
  const bytes = new Uint8Array(16);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `https://meet.jit.si/SkillSwap-MCC-${hex}`;
};

/**
 * Propose a study session to an accepted swap partner.
 */
const ScheduleSessionModal = ({ open, onClose, initialRequestId = null, onScheduled }) => {
  const { acceptedSwaps, me, students, uid } = useAppData();
  const toast = useToast();

  const [requestId, setRequestId] = useState('');
  const [skill, setSkill] = useState('');
  const [when, setWhen] = useState(defaultProposalTime());
  const [duration, setDuration] = useState(60);
  const [mode, setMode] = useState('in-person');
  const [venue, setVenue] = useState(CAMPUS_VENUES[0]);
  const [customVenue, setCustomVenue] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRequestId(initialRequestId || acceptedSwaps[0]?.id || '');
    setWhen(defaultProposalTime());
    setDuration(60);
    setMode('in-person');
    setVenue(CAMPUS_VENUES[0]);
    setCustomVenue('');
    setMeetingLink('');
    setNotes('');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialRequestId]);

  const request = acceptedSwaps.find((r) => r.id === requestId) || null;
  const partnerId = request ? (request.senderId === uid ? request.receiverId : request.senderId) : null;
  const partnerName = request ? (request.senderId === uid ? request.receiverName : request.senderName) : '';
  const partner = students.find((s) => s.uid === partnerId) || null;

  const skillOptions = useMemo(() => {
    if (!request) return [];
    const chosen = [...(request.offeredSkills || []), ...(request.requestedSkills || [])];
    const fallback = [...(request.senderSkillsToTeach || []), ...(request.receiverSkillsToTeach || [])];
    return Array.from(new Set(chosen.length ? chosen : fallback)).slice(0, 12);
  }, [request]);

  useEffect(() => {
    if (open) setSkill(skillOptions[0] || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requestId]);

  const submit = async () => {
    setError('');
    setSaving(true);
    try {
      const effectiveMeetingLink = mode === 'online' ? (meetingLink.trim() || generateSecureRoomLink()) : '';
      const created = await proposeSession({
        request,
        me: { uid, fullName: me?.fullName },
        skill,
        scheduledAt: new Date(when),
        durationMinutes: duration,
        mode,
        venue: venue === '__custom' ? customVenue : venue,
        meetingLink: effectiveMeetingLink,
        notes,
      });
      toast.success('Session proposed', { description: `${firstName(partnerName)} will be notified to confirm.` });
      onScheduled?.(created);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule a session"
      subtitle="Propose a time — your partner confirms with one tap."
      icon={CalendarPlus}
      size="lg"
      footer={acceptedSwaps.length > 0 && (
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={saving} disabled={!request || !skill}>
            <CalendarPlus size={16} /> Send proposal
          </Button>
        </>
      )}
    >
      {acceptedSwaps.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">No swap partners yet</p>
          <p className="mt-1 text-sm text-slate-500">Sessions can be scheduled once a swap request is accepted.</p>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <p className="field-label">Partner</p>
            <div className="flex flex-wrap gap-2">
              {acceptedSwaps.map((r) => {
                const name = r.senderId === uid ? r.receiverName : r.senderName;
                const otherId = r.senderId === uid ? r.receiverId : r.senderId;
                const active = r.id === requestId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRequestId(r.id)}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-bold transition ${active ? 'border-brand-400 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20 dark:border-brand-400/50 dark:bg-brand-500/15 dark:text-brand-200' : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300'}`}
                  >
                    <Avatar name={name} uid={otherId} avatarId={students.find((s) => s.uid === otherId)?.avatar} size="xs" />
                    {name}
                  </button>
                );
              })}
            </div>
            {partner?.availability && ((partner.availability.days || []).length > 0 || partner.availability.preferredTime) && (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                <Info size={13} className="mt-0.5 shrink-0" />
                {firstName(partnerName)} is usually free {(partner.availability.days || []).join(', ') || 'on weekdays'}
                {partner.availability.preferredTime ? ` · ${partner.availability.preferredTime}` : ''}
              </p>
            )}
          </div>

          <div>
            <p className="field-label">Skill focus</p>
            <div className="flex flex-wrap gap-1.5">
              {skillOptions.map((s) => (
                <button key={s} type="button" onClick={() => setSkill(s)} className={`chip ${skill === s ? 'border-brand-400 bg-brand-600 text-white' : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="session-when" className="field-label">Date & time</label>
              <input id="session-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="field" />
            </div>
            <div>
              <p className="field-label">Duration</p>
              <div className="flex flex-wrap gap-1.5">
                {SESSION_DURATIONS.map((d) => (
                  <button key={d} type="button" onClick={() => setDuration(d)} className={`chip ${duration === d ? 'border-brand-400 bg-brand-600 text-white' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>
                    <Clock size={12} /> {formatDuration(d)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="field-label">Where</p>
            <div className="mb-3 grid grid-cols-2 gap-2">
              {[
                { id: 'in-person', label: 'On campus', icon: MapPin },
                { id: 'online', label: 'Online call', icon: Video },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-bold transition ${mode === opt.id ? 'border-brand-400 bg-brand-50 text-brand-700 dark:border-brand-400/50 dark:bg-brand-500/15 dark:text-brand-200' : 'border-slate-200 text-slate-500 dark:border-white/10 dark:text-slate-400'}`}
                >
                  <opt.icon size={16} /> {opt.label}
                </button>
              ))}
            </div>
            {mode === 'in-person' ? (
              <div className="space-y-2">
                <select value={venue} onChange={(e) => setVenue(e.target.value)} className="field" aria-label="Campus venue">
                  {CAMPUS_VENUES.map((v) => <option key={v} value={v}>{v}</option>)}
                  <option value="__custom">Somewhere else…</option>
                </select>
                {venue === '__custom' && (
                  <input value={customVenue} onChange={(e) => setCustomVenue(e.target.value)} maxLength={200} placeholder="e.g. Botany garden benches" className="field" aria-label="Custom venue" />
                )}
              </div>
            ) : (
              <input value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} maxLength={300} placeholder="https://meet.google.com/… (optional)" className="field" aria-label="Meeting link" />
            )}
          </div>

          <div>
            <label htmlFor="session-notes" className="field-label">Agenda / notes</label>
            <textarea id="session-notes" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What should you both bring or prepare?" className="field resize-none" />
          </div>

          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">{error}</p>}
        </div>
      )}
    </Modal>
  );
};

export default ScheduleSessionModal;
