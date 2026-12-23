import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import Select from '../common/Select';
import Avatar from '../ui/Avatar';
import { SwapArrow } from '../swap/SwapSlip';
import { Alert, Choice, Spinner } from '../ui/primitives';
import { buttonClass } from '../common/buttonStyles';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { proposeSession } from '../../services/sessionService';
import { CAMPUS_VENUES, SESSION_DURATIONS, defaultProposalTime, whoTeaches } from '../../utils/sessions';
import { dayLabel, firstName, formatLength, formatTime, joinWords } from '../../utils/format';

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

const CUSTOM = '__custom';
const VENUES = [...CAMPUS_VENUES.map((v) => [v, v.replace(' — ', ', ')]), [CUSTOM, 'Somewhere else']];
const LENGTHS = SESSION_DURATIONS.map((d) => [d, formatLength(d)]);

/**
 * Suggest a time to someone you're swapping with. The arrow at the top fills
 * in as you choose, so you can check it before you send it.
 */
const ScheduleSessionModal = ({ open, onClose, initialRequestId = null, onScheduled }) => {
  const { acceptedSwaps, me, ready, students, uid } = useAppData();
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

  // Opened before the swaps were in? Pick the first one as soon as they are.
  useEffect(() => {
    if (open && !requestId && acceptedSwaps.length) setRequestId(acceptedSwaps[0].id);
  }, [open, requestId, acceptedSwaps]);

  const partnerOf = (r) => (r.senderId === uid ? { id: r.receiverId, name: r.receiverName } : { id: r.senderId, name: r.senderName });
  const request = acceptedSwaps.find((r) => r.id === requestId) || null;
  const partner = request ? partnerOf(request) : null;
  const them = firstName(partner?.name);
  const free = students.find((s) => s.uid === partner?.id)?.availability || {};

  const skills = useMemo(() => {
    if (!request) return [];
    const chosen = [...(request.offeredSkills || []), ...(request.requestedSkills || [])];
    const all = [...(request.senderSkillsToTeach || []), ...(request.receiverSkillsToTeach || [])];
    return Array.from(new Set(chosen.length ? chosen : all)).slice(0, 12);
  }, [request]);

  useEffect(() => {
    if (open) setSkill(skills[0] || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.id]);

  // An error goes away as soon as something is changed.
  useEffect(() => { setError(''); }, [requestId, skill, when, duration, mode, venue, customVenue, meetingLink]);

  const sideOf = (s) => {
    const teacher = whoTeaches({ skill: s, swapRequestId: requestId }, { ...me, uid }, acceptedSwaps);
    return teacher === 'me' ? 'give' : 'get';
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const created = await proposeSession({
        request,
        me: { uid, fullName: me?.fullName },
        skill,
        scheduledAt: new Date(when),
        durationMinutes: duration,
        mode,
        venue: venue === CUSTOM ? customVenue : venue,
        meetingLink: mode === 'online' ? (meetingLink.trim() || generateSecureRoomLink()) : '',
        notes,
      });
      toast.success(`Sent to ${them}`, { description: 'It’s on once they confirm.' });
      onScheduled?.(created);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!ready.requests) {
    return (
      <Modal open={open} onClose={onClose} title="Schedule a session" size="lg">
        <p role="status" className="flex items-center gap-3 text-lg text-muted"><Spinner /> Loading your swaps</p>
      </Modal>
    );
  }

  if (!acceptedSwaps.length) {
    return (
      <Modal open={open} onClose={onClose} title="No one to meet yet" footer={<Link to="/discover" onClick={onClose} className={buttonClass()}>Find someone to swap with</Link>}>
        <p className="text-lg">You can pick a time once someone says yes to a swap.</p>
      </Modal>
    );
  }

  const start = new Date(when);
  const valid = !Number.isNaN(start.getTime());
  const place = mode === 'online' ? 'Online' : (venue === CUSTOM ? customVenue.trim() || 'Somewhere else' : venue.replace(' — ', ', '));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule a session"
      size="lg"
      footer={(
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="schedule-form" loading={saving} disabled={!request || !skill || !valid}>Send to {them}</Button>
        </>
      )}
    >
      <form id="schedule-form" onSubmit={submit} className="space-y-6">
        <div className="rounded-lg bg-sunk p-4 sm:p-5">
          <p className="text-2xl font-bold leading-tight">{valid ? <>{dayLabel(start)}, <span className="whitespace-nowrap">{formatTime(start)}</span></> : 'Pick a day and time'}</p>
          {skill && <SwapArrow className="mt-3" side={sideOf(skill)} who={sideOf(skill) === 'give' ? `You teach ${them}` : `${them} teaches you`} what={skill} />}
          <p className="mt-3 text-base">{place}, for {formatLength(duration)}</p>
        </div>

        {acceptedSwaps.length > 1 && (
          <fieldset>
            <legend className="field-label">Who with?</legend>
            <div className="flex flex-wrap gap-2">
              {acceptedSwaps.map((r) => {
                const p = partnerOf(r);
                return (
                  <Choice key={r.id} on={r.id === requestId} onClick={() => setRequestId(r.id)} className="flex items-center gap-2">
                    <Avatar name={p.name} uid={p.id} avatarId={students.find((s) => s.uid === p.id)?.avatar} size="xs" />
                    {p.name}
                  </Choice>
                );
              })}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend className="field-label">Which skill?</legend>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => <Choice key={s} side={sideOf(s)} on={skill === s} onClick={() => setSkill(s)}>{s}</Choice>)}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="session-when" className="field-label">When?</label>
            <input id="session-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="field" />
          </div>
          <Select label="How long?" id="session-length" value={duration} onChange={(e) => setDuration(Number(e.target.value))} options={LENGTHS} />
          {(free.days?.length > 0 || free.preferredTime) && (
            <p className="-mt-2 text-base text-muted sm:col-span-2">
              {them} is usually free{free.days?.length ? ` on ${joinWords(free.days)}` : ''}{free.preferredTime ? `, ${free.preferredTime.charAt(0).toLowerCase()}${free.preferredTime.slice(1)}` : ''}.
            </p>
          )}
        </div>

        <fieldset>
          <legend className="field-label">Where?</legend>
          <div className="mb-3 flex gap-2">
            <Choice on={mode === 'in-person'} onClick={() => setMode('in-person')}>On campus</Choice>
            <Choice on={mode === 'online'} onClick={() => setMode('online')}>Online</Choice>
          </div>
          {mode === 'in-person' ? (
            <div className="space-y-3">
              <Select label="Place" id="session-venue" value={venue} onChange={(e) => setVenue(e.target.value)} options={VENUES} />
              {venue === CUSTOM && <input value={customVenue} onChange={(e) => setCustomVenue(e.target.value)} maxLength={200} placeholder="For example, the botany garden benches" className="field" aria-label="Where exactly?" />}
            </div>
          ) : (
            <div>
              <label htmlFor="session-link" className="field-label">Meeting link</label>
              <input id="session-link" type="url" inputMode="url" value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} maxLength={300} placeholder="https://" className="field" />
              <p className="mt-1.5 text-[15px] text-muted">Leave it empty and we’ll make a Jitsi Meet call for you both.</p>
            </div>
          )}
        </fieldset>

        <div>
          <label htmlFor="session-notes" className="field-label">Add a note</label>
          <textarea id="session-notes" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What should you both bring or read first?" className="field resize-none" />
        </div>

        {error && <Alert tone="bad">{error}</Alert>}
      </form>
    </Modal>
  );
};

export default ScheduleSessionModal;
