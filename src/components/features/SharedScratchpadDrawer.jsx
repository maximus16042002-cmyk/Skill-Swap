import React, { useState, useEffect } from 'react';
import { FileText, Code2, Link as LinkIcon, CheckSquare, Save, X, Sparkles, Copy, Check } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const SharedScratchpadDrawer = ({ isOpen, onClose, conversationId, partnerName, onShareToChat }) => {
  const toast = useToast();
  const storageKey = `skillswap_scratchpad_${conversationId}`;
  
  const [activeTab, setActiveTab] = useState('notes');
  const [notes, setNotes] = useState(() => {
    return localStorage.getItem(storageKey) || `## Study Notes & Syllabus with ${partnerName}\n- [ ] Topic 1:\n- [ ] Topic 2:\n\n### Key Resources & Links:\n- `;
  });
  const [codeSnippet, setCodeSnippet] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, notes);
    } catch {}
  }, [notes, storageKey]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(notes);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Notes copied to clipboard!');
  };

  const handleShareCode = () => {
    if (!codeSnippet.trim()) return;
    onShareToChat(`\`\`\`\n${codeSnippet.trim()}\n\`\`\``);
    setCodeSnippet('');
    toast.success('Code snippet shared to chat!');
  };

  return (
    <div className="absolute right-0 top-0 bottom-0 z-30 w-full sm:w-96 border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 flex flex-col animate-slideLeft">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-brand-500" />
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            Shared Scratchpad
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Copy notes"
          >
            {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 px-4 text-xs font-bold dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('notes')}
          className={`py-2.5 px-3 border-b-2 transition ${
            activeTab === 'notes'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Study Notes
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('code')}
          className={`py-2.5 px-3 border-b-2 transition flex items-center gap-1 ${
            activeTab === 'code'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Code2 size={13} /> Code Snippets
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 flex flex-col">
        {activeTab === 'notes' ? (
          <div className="flex-1 flex flex-col">
            <p className="text-[11px] text-slate-400 mb-2">
              Auto-saved shared checklist and notes for your study sessions with {partnerName}.
            </p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write down meeting notes, resources, and checklists here..."
              className="w-full flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 resize-none leading-relaxed"
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col space-y-3">
            <p className="text-[11px] text-slate-400">
              Paste code to format and share directly into the active chat with syntax fencing.
            </p>
            <textarea
              rows={8}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="Paste Python, JavaScript, HTML, SQL code here..."
              className="w-full flex-1 rounded-xl border border-slate-200 bg-slate-900 p-3 font-mono text-xs text-emerald-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 resize-none"
            />
            <button
              type="button"
              onClick={handleShareCode}
              disabled={!codeSnippet.trim()}
              className="w-full rounded-xl bg-brand-600 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50 transition"
            >
              Post Code to Chat
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SharedScratchpadDrawer;
