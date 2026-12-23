import React from 'react';
import Modal from './Modal';
import Button from '../common/Button';

/** Asks once before something that can't be undone. */
const ConfirmDialog = ({ open, title, children, action, busy = false, onConfirm, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    size="sm"
    title={title}
    footer={(
      <>
        <Button variant="ghost" onClick={onClose}>Keep it</Button>
        <Button variant="danger" loading={busy} onClick={onConfirm}>{action}</Button>
      </>
    )}
  >
    <div className="text-base">{children}</div>
  </Modal>
);

export default ConfirmDialog;
