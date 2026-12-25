import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, NotebookPen, Search, Send, Smile } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/common/Button';
import { buttonClass } from '../components/common/buttonStyles';
import { EmptyState, Spinner, Skeleton } from '../components/ui/primitives';
import SwapSlip from '../components/swap/SwapSlip';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import Scratchpad from '../components/features/Scratchpad';
import {
  subscribeToMessages,
  sendMessage,
  markConversationRead,
  ensureConversation,
  isConversationUnread,
  MAX_MESSAGE_LENGTH,
} from '../services/chatService';
import { otherParticipantId, otherParticipantName } from '../utils/sessions';
import { swapFromMySide } from '../utils/swaps';
import { timeAgo, formatTime, dayLabel, inSentence, isSameDay, toMillis, firstName, shortCourse } from '../utils/format';
import { usePageTitle } from '../hooks/usePageTitle';

const QUICK_REPLIES = ['When are you free this week?', 'Library at 4:30 works for me', 'Can you share the notes?', 'Thanks so much!'];
const EMOJIS = ['👋', '🙏', '🔥', '🎉', '😄', '👍', '📚', '💡'];
const GROUP_MS = 5 * 60000;
const WEEK_MS = 7 * 86400000;

/** Two messages sent by one person within a few minutes read as one. */
const together = (a, b) => Boolean(a && b)
  && a.senderId === b.senderId
  && isSameDay(a.createdAt, b.createdAt)
  && toMillis(b.createdAt) - toMillis(a.createdAt) < GROUP_MS;

/** Text between ``` marks is code, sent from the scratchpad. */
const MessageText = ({ text }) => text.split(/```\n?([\s\S]*?)\n?```/).map((part, i) => {
  if (!part.trim()) return null;
  return i % 2
    ? <pre key={i} className="my-1 overflow-x-auto rounded-md bg-ink-950 p-3 font-mono text-[15px] leading-relaxed text-white">{part}</pre>
    : <span key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere]">{part}</span>;
});

const ChatList = ({ conversations, activeId, uid, students }) => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = conversations.filter((c) => !q || otherParticipantName(c, uid).toLowerCase().includes(q));
  return (
    <>
      <div className="py-4 md:pr-5">
        <h1 className="text-[2.25rem] font-bold leading-[1.05] md:text-[2rem]">Messages</h1>
        <div className="relative mt-3">
          <Search size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" className="field pl-11" aria-label="Search chats by name" />
        </div>
      </div>
      <ul className="relative -mx-3 min-h-0 flex-1 overflow-y-auto pb-3 md:mr-0 md:pr-3">
        {shown.map((c) => {
          const otherId = otherParticipantId(c, uid);
          const name = otherParticipantName(c, uid);
          const unread = isConversationUnread(c, uid);
          const active = c.id === activeId;
          return (
            <li key={c.id}>
              <Link
                to={`/messages/${c.id}`}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg p-3 -outline-offset-2 ${active ? 'bg-sunk' : 'hover:bg-ink/5'}`}
              >
                <Avatar name={name} uid={otherId} avatarId={students.find((s) => s.uid === otherId)?.avatar} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`truncate text-lg leading-snug ${unread ? 'font-bold' : 'font-semibold'}`}>{name}</span>
                    <span className="shrink-0 text-[15px] text-muted">{timeAgo(c.lastMessageAt || c.createdAt)}</span>
                  </span>
                  <span className={`block truncate text-base leading-snug ${unread ? 'font-semibold' : 'text-muted'}`}>
                    {c.lastMessage ? `${c.lastSenderId === uid ? 'You: ' : ''}${c.lastMessage.replace(/```/g, '')}` : 'Say hello'}
                  </span>
                </span>
                {unread && <span className="h-3 w-3 shrink-0 rounded-full bg-ink"><span className="sr-only">Unread</span></span>}
              </Link>
            </li>
          );
        })}
        {!shown.length && <li className="px-3 py-6 text-base text-muted">No one called “{query}” here.</li>}
      </ul>
    </>
  );
};

const Composer = ({ them, showReplies, onSend }) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const input = useRef(null);
  const left = MAX_MESSAGE_LENGTH - text.length;

  useEffect(() => {
    // On a phone this would open the keyboard over the chat you came to read.
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const el = input.current;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight + 2, 150)}px`;
  }, [text]);

  const add = (more) => {
    setText((t) => (t + more).slice(0, MAX_MESSAGE_LENGTH));
    input.current?.focus();
  };

  const submit = async (e) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setText('');
    setShowEmoji(false);
    const sent = await onSend(value);
    if (!sent) setText((t) => t || value);
    setSending(false);
  };

  return (
    <form onSubmit={submit} className="pb-safe border-t border-line">
      {showReplies && !text && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-3 md:mx-0 md:px-0">
          {QUICK_REPLIES.map((reply) => (
            <button key={reply} type="button" onClick={() => add(reply)} className="min-h-11 shrink-0 rounded-lg border border-edge px-3.5 text-base hover:border-ink">{reply}</button>
          ))}
        </div>
      )}
      {showEmoji && (
        <div className="flex flex-wrap pt-2">
          {EMOJIS.map((e) => <button key={e} type="button" onClick={() => add(e)} className="flex h-11 w-11 items-center justify-center rounded-lg text-2xl hover:bg-sunk" aria-label={`Add ${e}`}>{e}</button>)}
        </div>
      )}
      <div className="flex items-end gap-1 py-3 sm:gap-2">
        <button type="button" onClick={() => setShowEmoji((s) => !s)} aria-expanded={showEmoji} className="-ml-2 flex h-12 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-sunk hover:text-ink sm:ml-0" aria-label="Emoji"><Smile size={24} /></button>
        <textarea
          ref={input}
          rows={1}
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
          }}
          enterKeyHint="send"
          placeholder={`Message ${them}`}
          className="field min-h-12 flex-1 resize-none"
          aria-label={`Message ${them}`}
          aria-describedby="composer-help"
        />
        {/* Keeping focus in the box keeps a phone's keyboard open. */}
        <Button type="submit" disabled={!text.trim() || sending} onMouseDown={(e) => e.preventDefault()} size="icon" className="!h-12 !w-12" aria-label="Send message">
          {sending ? <Spinner size={18} /> : <Send size={20} aria-hidden="true" />}
        </Button>
      </div>
      <p id="composer-help" className={`-mt-1 pb-3 text-[15px] text-muted ${left > 200 ? 'hidden sm:block' : ''}`}>
        {left > 200 ? 'Enter sends. Shift and Enter starts a new line.' : `${left} characters left`}
      </p>
    </form>
  );
};

const Thread = ({ conversation, request, nextMeeting, uid, students }) => {
  const toast = useToast();
  const [messages, setMessages] = useState(null);
  const [failed, setFailed] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [padOpen, setPadOpen] = useState(false);
  const [now] = useState(() => Date.now());
  const scroller = useRef(null);

  const otherId = otherParticipantId(conversation, uid);
  const otherName = otherParticipantName(conversation, uid);
  const other = students.find((s) => s.uid === otherId);
  const them = firstName(otherName);
  const { get, give } = request ? swapFromMySide(request, uid) : { get: [], give: [] };
  const hasSlip = get.length > 0 && give.length > 0;

  useEffect(() => subscribeToMessages(
    conversation.id,
    (list, meta) => {
      if (list.length || !meta?.fromCache) setMessages(list); // only the server knows that a chat is empty
      setFailed(false);
    },
    () => setFailed(true),
  ), [conversation.id]);

  // Tell them it's been read, as long as this chat is open.
  useEffect(() => {
    if (isConversationUnread(conversation, uid)) markConversationRead(conversation.id, uid);
  }, [conversation, uid]);

  const count = messages?.length;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, padOpen]);

  const send = async (value) => {
    try {
      await sendMessage(conversation.id, uid, value);
      return true;
    } catch (err) {
      toast.error('That message didn’t send', { description: err.message });
      return false;
    }
  };

  const active = toMillis(other?.lastActiveAt);
  const about = active && now - active < WEEK_MS ? `Active ${timeAgo(active)}` : shortCourse(other?.course);
  const readAt = toMillis(conversation.lastReadAt?.[otherId]);
  const lastMine = [...(messages || [])].reverse().find((m) => m.senderId === uid);
  const meeting = nextMeeting && `You meet ${inSentence(dayLabel(nextMeeting.scheduledAt))}, ${formatTime(nextMeeting.scheduledAt)}`;
  const slip = (className) => hasSlip && <SwapSlip joined them={them} get={get} give={give} fill="solid" size="sm" max={2} className={className} />;

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 md:pl-6">
      <div className="flex min-w-0 flex-1 flex-col xl:[&:not(:only-child)]:pr-5">
        <div className="border-b border-line">
          <div className="flex min-h-[4.5rem] items-center gap-3">
            <Link to="/messages" className="-ml-3 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-sunk md:hidden" aria-label="All chats"><ArrowLeft size={22} /></Link>
            <Avatar name={otherName} uid={otherId} avatarId={other?.avatar} size="md" />
            <div className="min-w-0 flex-1">
              {/* The list, with the page's heading, is hidden on phones while a chat is open */}
              <h1 className="sr-only md:hidden">Messages</h1>
              <h2 className="text-xl font-bold leading-tight"><Link to={`/student/${otherId}`} className="-mt-2.5 block w-fit max-w-full truncate pt-2.5 hover:underline hover:decoration-2 hover:underline-offset-4">{otherName}</Link></h2>
              {meeting && <Link to="/sessions" className="-mb-2.5 hidden w-fit max-w-full truncate pb-2.5 text-base leading-snug text-muted hover:text-ink hover:underline lg:block">{meeting}</Link>}
              <p className={`truncate text-base leading-snug text-muted ${meeting ? 'lg:hidden' : ''}`}>{about}</p>
            </div>
            <Button variant="outline" onClick={() => setPadOpen((o) => !o)} aria-expanded={padOpen} aria-label="Scratchpad" size="icon" className={padOpen ? '' : 'xl:w-auto xl:px-4'}><NotebookPen size={20} aria-hidden="true" />{!padOpen && <span className="hidden xl:inline">Scratchpad</span>}</Button>
            <Button onClick={() => setScheduleOpen(true)} aria-label="Schedule a session" size="icon" className="sm:w-auto sm:px-4"><CalendarPlus size={20} aria-hidden="true" /><span className="hidden sm:inline">Schedule</span></Button>
          </div>
          {slip(`hidden pb-4 lg:grid ${padOpen ? '' : 'grid-cols-2'}`)}
        </div>

        <div ref={scroller} role="log" aria-label={`Chat with ${otherName}`} tabIndex={0} className="relative -mx-4 min-h-0 flex-1 overflow-y-auto px-4 py-5 -outline-offset-2 md:-mr-2 md:ml-0 md:pl-0 md:pr-2">
          {failed && !messages ? (
            <p className="text-lg text-muted">These messages couldn’t be loaded. Check your connection, then refresh the page.</p>
          ) : !messages ? (
            <div className="space-y-3" role="status" aria-label="Loading messages"><Skeleton className="h-11 w-2/3" /><Skeleton className="ml-auto h-11 w-1/2" /><Skeleton className="h-11 w-1/3" /></div>
          ) : (
            <>
              <div className={`mb-6 ${count ? 'lg:hidden' : ''}`}>
                {slip('lg:hidden')}
                <p className={`text-base text-muted ${hasSlip ? 'mt-3 lg:mt-0' : ''}`}>
                  {count ? 'You both said yes to this swap.' : `You and ${them} both said yes. Say hello, and suggest a time to meet.`}
                  {meeting && <Link to="/sessions" className="text-link ml-1 inline-flex min-h-11 items-center lg:hidden">{meeting}</Link>}
                </p>
              </div>
              <ol>
                {messages.map((m, i) => {
                  const mine = m.senderId === uid;
                  const follows = together(messages[i - 1], m);
                  const continues = together(m, messages[i + 1]);
                  const newDay = !messages[i - 1] || !isSameDay(messages[i - 1].createdAt, m.createdAt);
                  const state = !mine ? '' : m.pending ? ', sending' : m.id === lastMine?.id && readAt >= toMillis(m.createdAt) ? ', seen' : ', sent';
                  return (
                    <li key={m.id} className={follows ? 'mt-1' : newDay ? '' : 'mt-4'}>
                      {newDay && <p className="py-4 text-center text-[15px] font-semibold text-muted">{dayLabel(m.createdAt)}</p>}
                      <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        {!follows && <span className="sr-only">{mine ? 'You' : them}</span>}
                        <div className={`max-w-[84%] rounded-2xl px-4 py-2.5 leading-snug sm:max-w-[34rem] ${mine ? 'bg-ink text-page' : 'border border-line bg-paper'} ${continues ? '' : mine ? 'rounded-br-sm' : 'rounded-bl-sm'}`}>
                          <MessageText text={m.text} />
                        </div>
                        {!continues && <p className="mt-1 text-sm text-muted">{formatTime(m.createdAt)}{state}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>

        <Composer them={them} showReplies={count !== undefined && count < 4} onSend={send} />
      </div>

      {padOpen && <Scratchpad conversationId={conversation.id} partner={them} onSend={send} onClose={() => setPadOpen(false)} />}
      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} initialRequestId={conversation.swapRequestId} />
    </div>
  );
};

const MessagesPage = () => {
  usePageTitle('Messages');
  const { conversationId } = useParams();
  const toast = useToast();
  const { conversations, uid, students, ready, requests, sessionGroups } = useAppData();
  const [opening, setOpening] = useState(false);

  const active = useMemo(() => conversations.find((c) => c.id === conversationId) || null, [conversations, conversationId]);
  const request = requests.find((r) => r.id === conversationId);

  // A swap accepted before chat existed gets its chat the first time it's opened.
  useEffect(() => {
    if (!conversationId || active || !ready.conversations || !ready.requests || opening) return;
    if (request?.status !== 'accepted') return;
    setOpening(true);
    ensureConversation(request)
      .catch((err) => toast.error('Couldn’t open this chat', { description: err.message }))
      .finally(() => setOpening(false));
  }, [conversationId, active, ready.conversations, ready.requests, request, opening, toast]);

  if (ready.conversations && conversations.length === 0 && !conversationId) {
    return (
      <div className="pt-6 sm:pt-10">
        <h1 className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3rem]">Messages</h1>
        <EmptyState
          title="No chats yet"
          description="A chat opens as soon as one of you says yes to a swap."
          action={(
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/discover" className={buttonClass({ size: 'lg' })}>Find someone to swap with</Link>
              <Link to="/requests" className={buttonClass({ size: 'lg', variant: 'outline' })}>See your requests</Link>
            </div>
          )}
        />
      </div>
    );
  }

  return (
    <div className="grid h-full grid-rows-[minmax(0,1fr)] md:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)]">
      <div className={`${conversationId ? 'hidden md:flex' : 'flex'} min-h-0 flex-col md:border-r md:border-line`}>
        {ready.conversations ? (
          <ChatList conversations={conversations} activeId={conversationId} uid={uid} students={students} />
        ) : (
          <div className="space-y-4 py-5 md:pr-5" role="status" aria-label="Loading chats"><Skeleton className="h-9 w-40" />{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        )}
      </div>
      <div className={`${conversationId ? 'flex' : 'hidden md:flex'} min-h-0`}>
        {active ? (
          <Thread
            key={active.id}
            conversation={active}
            request={request}
            nextMeeting={sessionGroups.upcoming.find((s) => s.swapRequestId === active.id)}
            uid={uid}
            students={students}
          />
        ) : conversationId && (opening || !ready.conversations || !ready.requests) ? (
          <div className="flex flex-1 items-center justify-center text-muted"><Spinner /></div>
        ) : (
          <EmptyState
            className="flex-1"
            title={conversationId ? 'This chat isn’t here' : 'Pick a chat'}
            description={conversationId ? 'A chat opens once you’ve both said yes to a swap.' : 'Choose someone on the left to read and reply.'}
            action={conversationId && <Link to="/messages" className={buttonClass({ variant: 'outline' })}>See all chats</Link>}
          />
        )}
      </div>
    </div>
  );
};

export default MessagesPage;
