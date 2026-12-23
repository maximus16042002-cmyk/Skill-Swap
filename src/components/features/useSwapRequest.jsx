import React, { useState } from 'react';
import SwapRequestModal from './SwapRequestModal';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { createSwapRequest } from '../../services/firestoreService';
import { firstName } from '../../utils/format';

const NO_STUDENT = {};

/**
 * Asking someone to swap, from any page.
 * Call `ask(student)` to open the slip, and render `dialog` once on the page.
 */
export const useSwapRequest = () => {
  const { me, uid } = useAppData();
  const toast = useToast();
  const [student, setStudent] = useState(NO_STUDENT);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const ask = (person) => {
    setStudent(person);
    setOpen(true);
  };

  const send = async ({ offeredSkills, requestedSkills, message }) => {
    setSending(true);
    try {
      await createSwapRequest({
        senderId: uid,
        senderName: me?.fullName,
        receiverId: student.uid,
        receiverName: student.fullName,
        senderSkillsToTeach: me?.skillsToTeach || [],
        senderSkillsToLearn: me?.skillsToLearn || [],
        receiverSkillsToTeach: student.skillsToTeach || [],
        receiverSkillsToLearn: student.skillsToLearn || [],
        message,
        offeredSkills,
        requestedSkills,
        senderCourse: me?.course,
        receiverCourse: student.course,
      });
      setOpen(false);
      toast.success(`Request sent to ${student.fullName}`, { description: 'Their answer will show up in Requests.' });
    } catch (err) {
      toast.error('Couldn’t send the request', { description: err.message });
    } finally {
      setSending(false);
    }
  };

  const dialog = (
    <SwapRequestModal
      open={open}
      onClose={() => setOpen(false)}
      title={`Request a swap with ${firstName(student.fullName)}`}
      me={{ ...me, uid }}
      student={student}
      submitting={sending}
      onSubmit={send}
    />
  );

  return { ask, dialog };
};
