import React, { useRef } from 'react';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import { buttonClass } from '../common/buttonStyles';
import { callLink, otherParticipantName } from '../../utils/sessions';
import { firstName } from '../../utils/format';

/** The video call, inside the app. Only for calls on Jitsi Meet: other sites don't allow it. */
const StudyRoomModal = ({ open, onClose, session, uid }) => {
  const frame = useRef(null);
  const url = callLink(session, uid);
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={`${session.skill} with ${firstName(otherParticipantName(session, uid))}`}
      subtitle="This call runs on Jitsi Meet, a free public service. Anyone with the link could join, so set a password in the call if you want it private."
      footer={(
        <>
          <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: 'outline' })}>Open in a new tab</a>
          <Button variant="outline" onClick={() => frame.current?.requestFullscreen?.()}>Full screen</Button>
        </>
      )}
    >
      <iframe
        ref={frame}
        src={url}
        title="Video call"
        className="h-[52dvh] w-full rounded-lg border border-line bg-ink-950 [color-scheme:light]"
        allow="camera; microphone; fullscreen; display-capture; autoplay"
      />
      <p className="mt-3 text-base text-muted">When you’ve finished, both of you mark the session as done.</p>
    </Modal>
  );
};

export default StudyRoomModal;
