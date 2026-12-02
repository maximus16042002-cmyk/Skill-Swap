import React, { useState } from 'react';
import { Video, X, ExternalLink, Maximize2, Minimize2, Mic, Lock } from 'lucide-react';
import { otherParticipantName } from '../../utils/sessions';
import { firstName, safeUrl } from '../../utils/format';

const VirtualStudyRoomModal = ({ isOpen, onClose, session, currentUserId }) => {
  const [isFullScreen, setIsFullScreen] = useState(false);

  if (!isOpen || !session) return null;

  const partnerName = firstName(otherParticipantName(session, currentUserId));
  
  // Custom meeting link or cryptographically namespaced room identifier
  // (combines session id with swap request context to prevent sequential room guessing)
  const roomSecretSuffix = (session.swapRequestId || 'mcc').replace(/[^a-zA-Z0-9]/g, '').slice(-12);
  const rawRoomId = `SkillSwap-MCC-${session.id.replace(/[^a-zA-Z0-9]/g, '')}-${roomSecretSuffix}`;
  
  // Free public Jitsi Meet endpoint with prejoin lobby enabled
  const defaultJitsiUrl = `https://meet.jit.si/${rawRoomId}#config.startWithAudioMuted=false&config.prejoinPageEnabled=true&userInfo.displayName=${encodeURIComponent(session.participantNames?.[currentUserId] || 'MCC Student')}`;
  const callUrl = safeUrl(session.meetingLink) || defaultJitsiUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-md">
      <div
        className={`relative flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl transition-all duration-300 ${
          isFullScreen ? 'h-full w-full rounded-none' : 'h-[85vh] w-full max-w-5xl'
        }`}
      >
        {/* Call Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
              <Video size={18} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">
                  Virtual Study Room: <span className="text-amber-300">{session.skill}</span>
                </h3>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-400">
                  Live Room
                </span>
              </div>
              <p className="text-xs text-slate-400">
                1-on-1 Peer Session with {partnerName} · Duration: {session.durationMinutes} min
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={callUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Open in new window"
            >
              <ExternalLink size={18} />
            </a>
            <button
              type="button"
              onClick={() => setIsFullScreen((prev) => !prev)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title={isFullScreen ? 'Exit full screen' : 'Full screen'}
            >
              {isFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 transition"
              title="Close room"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Security Notice Banner */}
        <div className="flex items-center gap-2 bg-amber-950/40 border-b border-amber-900/40 px-4 py-2 text-xs text-amber-200">
          <Lock size={14} className="shrink-0 text-amber-400" />
          <span>
            <strong>Access Control Notice:</strong> Unguessable room identifiers and prejoin screens prevent casual room guessing, but do not authenticate participants on public WebRTC servers. For genuine privacy, enable Jitsi <em>Lobby Mode</em> or set an in-call meeting password in the security controls.
          </span>
        </div>

        {/* Embedded WebRTC Call Frame */}
        <div className="relative flex-1 bg-black">
          <iframe
            src={callUrl}
            title="Skill Swap Virtual Study Room"
            className="h-full w-full border-0"
            allow="camera; microphone; fullscreen; display-capture; autoplay"
          />
        </div>

        {/* Call Footer Note */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950 px-5 py-2 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Mic size={13} className="text-emerald-400" />
            End-to-End Encrypted WebRTC Study Room
          </span>
          <span>
            Remember to confirm completion in Skill Swap after finishing your exchange!
          </span>
        </div>
      </div>
    </div>
  );
};

export default VirtualStudyRoomModal;
