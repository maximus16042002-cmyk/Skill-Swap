import React, { useState } from 'react';
import { X } from 'lucide-react';
import Button from '../common/Button';
import { Tabs } from '../ui/primitives';
import { useToast } from '../../context/ToastContext';
import { MAX_MESSAGE_LENGTH } from '../../services/chatService';

const FENCE = '```';
const TABS = [{ id: 'notes', label: 'Notes' }, { id: 'code', label: 'Code' }];

const readNotes = (key) => {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
};

/**
 * Your own notes for one swap, beside the chat. They stay in this browser:
 * nothing here reaches the other person until you send it.
 *
 * @param {(text: string) => Promise<boolean>} onSend  posts to the chat, true once it's sent
 */
const Scratchpad = ({ conversationId, partner, onSend, onClose }) => {
  const toast = useToast();
  const key = `skillswap_scratchpad_${conversationId}`;
  const [tab, setTab] = useState('notes');
  const [notes, setNotes] = useState(() => readNotes(key));
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);

  const isCode = tab === 'code';
  const value = isCode ? code : notes;
  const message = isCode ? `${FENCE}\n${code.trim()}\n${FENCE}` : notes.trim();
  const tooLong = message.length > MAX_MESSAGE_LENGTH;

  const write = (text) => {
    if (isCode) {
      setCode(text);
      return;
    }
    setNotes(text);
    try {
      localStorage.setItem(key, text);
    } catch {
      // A full or blocked store only means these notes won't survive a refresh.
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Copied');
    } catch {
      toast.error('Couldn’t copy that', { description: 'Select the text and copy it yourself.' });
    }
  };

  const send = async () => {
    setSending(true);
    const sent = await onSend(message);
    setSending(false);
    if (!sent) return;
    if (isCode) setCode('');
    // Where the scratchpad covers the chat, step aside so they can see it arrive.
    if (window.innerWidth < 1280) onClose();
  };

  return (
    <aside aria-label="Scratchpad" className="absolute inset-0 z-10 flex flex-col bg-page md:pl-6 xl:static xl:w-96 xl:shrink-0 xl:border-l xl:border-line xl:pl-5">
      <div className="flex min-h-[4.5rem] items-center justify-between gap-3">
        <h3 className="text-xl font-bold">Scratchpad</h3>
        <button type="button" onClick={onClose} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-sunk hover:text-ink" aria-label="Close scratchpad"><X size={20} /></button>
      </div>
      <Tabs tabs={TABS} value={tab} onChange={setTab} layoutId="scratchpad-tabs" label="Scratchpad" />
      <label htmlFor="scratchpad" className="py-3 text-base leading-snug text-muted">
        {isCode ? 'Code you paste here keeps its spacing in the chat.' : `Saved on this device only. ${partner} can’t see your notes until you send them.`}
      </label>
      <textarea
        id="scratchpad"
        autoFocus
        value={value}
        onChange={(e) => write(e.target.value)}
        placeholder={isCode ? 'Paste your code' : 'Topics to cover, links, things to bring'}
        spellCheck={!isCode}
        className={`field min-h-0 flex-1 resize-none ${isCode ? 'whitespace-pre font-mono text-base' : ''}`}
      />
      {tooLong && <p className="pt-2 text-[15px] text-bad">That’s too long for one message. {MAX_MESSAGE_LENGTH} characters is the most.</p>}
      <div className="flex gap-2 py-3">
        <Button className="flex-1" onClick={send} loading={sending} disabled={!value.trim() || tooLong}>Send to chat</Button>
        <Button variant="outline" onClick={copy} disabled={!value.trim()}>Copy</Button>
      </div>
    </aside>
  );
};

export default Scratchpad;
