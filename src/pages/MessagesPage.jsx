import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Search, ArrowLeft, Send, CalendarPlus, CheckCheck, Check, Clock, Compass, UserRound, Smile, FileText } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import { EmptyState, Spinner, Skeleton } from '../components/ui/primitives';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import SharedScratchpadDrawer from '../components/features/SharedScratchpadDrawer';
import {
  subscribeToMessages,
  sendMessage,
  markConversationRead,
  ensureConversation,
  isConversationUnread,
  MAX_MESSAGE_LENGTH,
} from '../services/chatService';
import { otherParticipantId, otherParticipantName } from '../utils/sessions';
import { timeAgo, formatTime, dayLabel, isSameDay, toMillis, firstName, shortCourse } from '../utils/format';

const QUICK_REPLIES = ['When are you free this week? 📅', 'Thanks so much! 🙏', 'Library at 4:30 works for me', 'Can you share the notes?'];
const EMOJIS = ['👋', '🙏', '🔥', '🎉', '😄', '👍', '📚', '💡'];

const ConversationList = ({ conversations, activeId, uid, students, query, setQuery }) => {
  const [now] = useState(() => Date.now());
  const filtered = conversations.filter((c) => {
    if (!query.trim()) return true;
    return otherParticipantName(c, uid).toLowerCase().includes(query.trim().toLowerCase());
  });
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-100 p-4 dark:border-white/[0.06]">
        <h1 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white"><MessageCircle size={18} className="text-brand-500" /> Messages</h1>
        <div className="relative mt-3">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search conversations" className="field h-9 pl-9 text-xs" aria-label="Search conversations" />
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto p-2">
        {filtered.map((c) => {
          const otherId = otherParticipantId(c, uid);
          const name = otherParticipantName(c, uid);
          const unread = isConversationUnread(c, uid);
          const other = students.find((s) => s.uid === otherId);
          const active = c.id === activeId;
          return (
            <li key={c.id}>
              <Link
                to={`/messages/${c.id}`}
                className={`relative flex items-center gap-3 rounded-2xl p-3 transition ${active ? 'bg-brand-50 dark:bg-brand-500/[0.12]' : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'}`}
              >
                {active && <motion.span layoutId="chat-active" className="absolute inset-y-3 left-0 w-1 rounded-full bg-brand-500" />}
                <Avatar name={name} uid={otherId} avatarId={other?.avatar} size="md" online={now - toMillis(other?.lastActiveAt) < 3600000} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate text-sm ${unread ? 'font-black text-slate-900 dark:text-white' : 'font-bold text-slate-700 dark:text-slate-200'}`}>{name}</p>
                    <span className="shrink-0 text-[10px] font-semibold text-slate-400">{timeAgo(c.lastMessageAt || c.createdAt)}</span>
                  </div>
                  <p className={`truncate text-xs ${unread ? 'font-semibold text-slate-800 dark:text-slate-200' : 'text-slate-500'}`}>
                    {c.lastMessage ? `${c.lastSenderId === uid ? 'You: ' : ''}${c.lastMessage}` : 'Say hello 👋'}
                  </p>
                </div>
                {unread && (
                  <span role="status" aria-label="Unread message" className="h-2.5 w-2.5 shrink-0 rounded-full bg-carmel-500 shadow-glow-carmel" />
                )}
              </Link>
            </li>
          );
        })}
        {!filtered.length && <li className="px-4 py-8 text-center text-xs text-slate-500">No conversations match “{query}”.</li>}
      </ul>
    </div>
  );
};

const Thread = ({ conversation, uid, students, onBack }) => {
  const toast = useToast();
  const [messages, setMessages] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [now] = useState(() => Date.now());
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const otherId = otherParticipantId(conversation, uid);
  const otherName = otherParticipantName(conversation, uid);
  const other = students.find((s) => s.uid === otherId);

  useEffect(() => {
    setMessages(null);
    return subscribeToMessages(conversation.id, setMessages, (err) => toast.error('Could not load messages', { description: err.message }));
  }, [conversation.id, toast]);

  // Read receipt whenever the partner's latest message is newer than mine.
  useEffect(() => {
    if (isConversationUnread(conversation, uid)) markConversationRead(conversation.id, uid);
  }, [conversation, uid]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages?.length, conversation.id]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [conversation.id]);

  const send = async (raw = text) => {
    const value = raw.trim();
    if (!value || sending) return;
    setSending(true);
    setText('');
    setShowEmoji(false);
    try {
      await sendMessage(conversation.id, uid, value);
    } catch (err) {
      setText(value);
      toast.error('Message not sent', { description: err.message });
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const partnerReadAt = toMillis(conversation.lastReadAt?.[otherId]);
  const lastMine = [...(messages || [])].reverse().find((m) => m.senderId === uid);

  return (
    <div className="relative flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-white/[0.06]">
        <button type="button" onClick={onBack} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 md:hidden" aria-label="Back to conversations"><ArrowLeft size={18} /></button>
        <Link to={`/student/${otherId}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={otherName} uid={otherId} avatarId={other?.avatar} size="md" online={now - toMillis(other?.lastActiveAt) < 3600000} />
          <div className="min-w-0">
            <p className="truncate text-sm font-black text-slate-900 dark:text-white">{otherName}</p>
            <p className="truncate text-xs text-slate-500">{other ? `${shortCourse(other.course)} · ${other.headline || 'Swap partner'}` : 'Swap partner'}</p>
          </div>
        </Link>
        <button type="button" onClick={() => setScratchpadOpen((s) => !s)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10">
          <FileText size={14} className="text-brand-500" /> <span className="hidden sm:inline">Scratchpad</span>
        </button>
        <button type="button" onClick={() => setScheduleOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white shadow-glow-brand hover:bg-brand-500">
          <CalendarPlus size={14} /> <span className="hidden sm:inline">Schedule</span>
        </button>
        <Link to={`/student/${otherId}`} className="hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 sm:block" aria-label="View profile"><UserRound size={18} /></Link>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-1 overflow-y-auto bg-slate-50/50 px-4 py-5 dark:bg-transparent">
        {messages === null && (
          <div className="space-y-3">
            <Skeleton className="h-10 w-2/3" /><Skeleton className="ml-auto h-10 w-1/2" /><Skeleton className="h-10 w-1/3" />
          </div>
        )}
        {messages?.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Avatar name={otherName} uid={otherId} avatarId={other?.avatar} size="xl" />
            <p className="mt-3 text-base font-black text-slate-900 dark:text-white">You and {firstName(otherName)} are swap partners 🎉</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">Break the ice — suggest a time and place for your first session.</p>
          </div>
        )}
        {messages?.map((m, i) => {
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const mine = m.senderId === uid;
          const newDay = !prev || !isSameDay(prev.createdAt, m.createdAt);
          const groupedWithPrev = prev && prev.senderId === m.senderId && !newDay && toMillis(m.createdAt) - toMillis(prev.createdAt) < 5 * 60000;
          const groupedWithNext = next && next.senderId === m.senderId && isSameDay(next.createdAt, m.createdAt) && toMillis(next.createdAt) - toMillis(m.createdAt) < 5 * 60000;
          const isLastMine = lastMine && m.id === lastMine.id;
          return (
            <React.Fragment key={m.id}>
              {newDay && (
                <div className="flex items-center justify-center py-3">
                  <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 shadow-sm dark:bg-white/[0.06]">{dayLabel(m.createdAt)}</span>
                </div>
              )}
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.18 }}
                className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'} ${groupedWithPrev ? '' : 'pt-2'}`}
              >
                {!mine && (
                  <span className="w-7 shrink-0">{!groupedWithNext && <Avatar name={otherName} uid={otherId} avatarId={other?.avatar} size="xs" />}</span>
                )}
                <div className={`group max-w-[78%] sm:max-w-[65%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div
                    className={`whitespace-pre-wrap break-words px-3.5 py-2 text-sm leading-relaxed shadow-sm ${mine
                      ? `bg-gradient-to-br from-brand-600 to-violet-600 text-white ${groupedWithNext ? 'rounded-2xl rounded-br-md' : 'rounded-2xl rounded-br-sm'}`
                      : `bg-white text-slate-800 dark:bg-white/[0.07] dark:text-slate-100 ${groupedWithNext ? 'rounded-2xl rounded-bl-md' : 'rounded-2xl rounded-bl-sm'}`}`}
                  >
                    {m.text}
                  </div>
                  {!groupedWithNext && (
                    <span className="mt-1 flex items-center gap-1 px-1 text-[10px] font-semibold text-slate-400">
                      {formatTime(m.createdAt)}
                      {mine && (m.pending
                        ? <Clock size={11} aria-label="Sending" />
                        : isLastMine && partnerReadAt >= toMillis(m.createdAt)
                          ? <span className="flex items-center gap-0.5 text-brand-500"><CheckCheck size={12} /> Seen</span>
                          : <Check size={12} aria-label="Sent" />)}
                    </span>
                  )}
                </div>
              </motion.div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Composer */}
      <div className="border-t border-slate-100 p-3 dark:border-white/[0.06]">
        {messages?.length === 0 || (!text && messages && messages.length < 4) ? (
          <div className="mb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_REPLIES.map((q) => (
              <button key={q} type="button" onClick={() => send(q)} className="shrink-0 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-300 hover:text-brand-600 dark:border-white/10 dark:text-slate-300 dark:hover:text-brand-300">
                {q}
              </button>
            ))}
          </div>
        ) : null}
        <AnimatePresence>
          {showEmoji && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="mb-2 flex gap-1">
              {EMOJIS.map((e) => (
                <button key={e} type="button" onClick={() => { setText((t) => t + e); inputRef.current?.focus(); }} className="rounded-lg p-1.5 text-lg transition hover:scale-110 hover:bg-slate-100 dark:hover:bg-white/10" aria-label={`Insert ${e}`}>{e}</button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => setShowEmoji((s) => !s)} className="rounded-xl p-2.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white" aria-label="Emoji"><Smile size={20} /></button>
          <div className="relative flex-1">
            <textarea
              ref={inputRef}
              rows={1}
              value={text}
              maxLength={MAX_MESSAGE_LENGTH}
              onChange={(e) => {
                setText(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
              }}
              onKeyDown={onKeyDown}
              placeholder={`Message ${firstName(otherName)}…`}
              className="field max-h-36 resize-none py-2.5 pr-12"
              aria-label="Message"
            />
            {text.length > MAX_MESSAGE_LENGTH - 200 && <span className="absolute bottom-2 right-3 text-[10px] font-bold text-amber-500">{MAX_MESSAGE_LENGTH - text.length}</span>}
          </div>
          <button
            type="button"
            onClick={() => send()}
            disabled={!text.trim() || sending}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-glow-brand transition hover:scale-105 disabled:scale-100 disabled:opacity-40"
            aria-label="Send message"
          >
            {sending ? <Spinner size={16} /> : <Send size={17} />}
          </button>
        </div>
        <p className="mt-1.5 hidden px-1 text-[10px] text-slate-400 sm:block">Enter to send · Shift + Enter for a new line</p>
      </div>

      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} initialRequestId={conversation.swapRequestId} />
      <SharedScratchpadDrawer
        isOpen={scratchpadOpen}
        onClose={() => setScratchpadOpen(false)}
        conversationId={conversation.id}
        partnerName={firstName(otherName)}
        onShareToChat={(snip) => send(snip)}
      />
    </div>
  );
};

const MessagesPage = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { conversations, uid, students, ready, requests } = useAppData();
  const [query, setQuery] = useState('');
  const [opening, setOpening] = useState(false);

  const active = useMemo(() => conversations.find((c) => c.id === conversationId) || null, [conversations, conversationId]);

  // Opening a chat for a swap accepted before chat existed creates the thread.
  useEffect(() => {
    if (!conversationId || active || !ready.conversations || !ready.requests || opening) return;
    const request = requests.find((r) => r.id === conversationId);
    if (!request || request.status !== 'accepted') return;
    setOpening(true);
    ensureConversation(request)
      .catch((err) => toast.error('Could not open chat', { description: err.message }))
      .finally(() => setOpening(false));
  }, [conversationId, active, ready.conversations, ready.requests, requests, opening, toast]);

  const height = 'h-[calc(100dvh-9.5rem)] lg:h-[calc(100dvh-6.5rem)]';

  if (ready.conversations && conversations.length === 0 && !conversationId) {
    return (
      <div className="surface mt-2">
        <EmptyState
          icon={MessageCircle}
          title="No conversations yet"
          description="Chats open automatically when a swap request is accepted. Send a few proposals to get started!"
          action={(
            <div className="flex gap-2">
              <Link to="/discover" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white"><Compass size={16} /> Discover</Link>
              <Link to="/requests" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 dark:border-white/10 dark:text-slate-300">View requests</Link>
            </div>
          )}
        />
      </div>
    );
  }

  return (
    <div className={`surface grid grid-cols-1 overflow-hidden md:grid-cols-[18rem_1fr] xl:grid-cols-[20rem_1fr] ${height}`}>
      <div className={`${conversationId ? 'hidden md:block' : 'block'} min-h-0 min-w-0 border-r border-slate-100 dark:border-white/[0.06]`}>
        {!ready.conversations ? (
          <div className="space-y-3 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : (
          <ConversationList conversations={conversations} activeId={conversationId} uid={uid} students={students} query={query} setQuery={setQuery} />
        )}
      </div>
      <div className={`${conversationId ? 'flex' : 'hidden md:flex'} min-h-0 min-w-0 flex-col`}>
        {active ? (
          <Thread key={active.id} conversation={active} uid={uid} students={students} onBack={() => navigate('/messages')} />
        ) : conversationId && (opening || !ready.conversations) ? (
          <div className="flex flex-1 items-center justify-center text-slate-400"><Spinner /></div>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              icon={MessageCircle}
              title={conversationId ? 'Conversation not found' : 'Pick a conversation'}
              description={conversationId ? 'Chats are available once a swap request has been accepted.' : 'Choose a swap partner on the left to start chatting.'}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagesPage;
