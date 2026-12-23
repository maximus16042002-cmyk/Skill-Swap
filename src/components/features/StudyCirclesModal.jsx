import React, { useState } from 'react';
import { Users, Calendar, MapPin, Plus, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const INITIAL_CIRCLES = [
  {
    id: 'circle-1',
    title: 'Python Data Analytics & Pandas Sprint',
    hostName: 'Ananya Sharma',
    hostCourse: 'BCA 3rd Year',
    skill: 'Python',
    venue: 'Central Library Lab 2',
    dayTime: 'Every Tuesday & Thursday, 4:30 PM',
    maxSeats: 8,
    members: ['ananya.s@mountcarmeluniversity.edu.in', 'pooja.h@mountcarmeluniversity.edu.in', 'rhea.m@mountcarmeluniversity.edu.in'],
    description: 'Weekly peer code-along focusing on real dataset wrangling, Pandas functions, and project building.',
  },
  {
    id: 'circle-2',
    title: 'UI/UX Design Jam & Auto-Layout Workshop',
    hostName: 'Pooja Hegde',
    hostCourse: 'B.Sc Data Science',
    skill: 'Figma',
    venue: 'Media Studies Common Room',
    dayTime: 'Every Wednesday, 3:30 PM',
    maxSeats: 6,
    members: ['pooja.h@mountcarmeluniversity.edu.in', 'kavya.r@mountcarmeluniversity.edu.in'],
    description: 'Bring your laptop! We design portfolio components together and review each other’s user interfaces.',
  },
  {
    id: 'circle-3',
    title: 'Public Speaking & Presentation Mastery',
    hostName: 'Diya Menon',
    hostCourse: 'BA Journalism',
    skill: 'Public Speaking',
    venue: 'Auditorium Quadrangle Garden',
    dayTime: 'Every Friday, 4:00 PM',
    maxSeats: 10,
    members: ['diya.m@mountcarmeluniversity.edu.in'],
    description: 'Low-stress impromptu speaking drills, body language feedback, and confidence building.',
  },
];

const SAMPLE_IDS = new Set(INITIAL_CIRCLES.map((c) => c.id));

const StudyCirclesModal = ({ isOpen, onClose }) => {
  const { currentUser, userProfile } = useAuth();
  const toast = useToast();
  const [circles, setCircles] = useState(() => {
    try {
      const stored = localStorage.getItem('skillswap_circles');
      return stored ? JSON.parse(stored) : INITIAL_CIRCLES;
    } catch {
      return INITIAL_CIRCLES;
    }
  });

  const [showHostForm, setShowHostForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newVenue, setNewVenue] = useState('Central Library');
  const [newDayTime, setNewDayTime] = useState('Thursdays at 4:30 PM');
  const [newDesc, setNewDesc] = useState('');

  if (!isOpen) return null;

  const userEmail = currentUser?.email || 'me@mountcarmeluniversity.edu.in';

  const handleToggleRsvp = (circleId) => {
    setCircles((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== circleId) return c;
        const isJoined = c.members.includes(userEmail);
        const members = isJoined
          ? c.members.filter((e) => e !== userEmail)
          : [...c.members, userEmail];
        return { ...c, members };
      });
      try {
        localStorage.setItem('skillswap_circles', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    toast.success('Saved on this device');
  };

  const handleCreateCircle = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSkill.trim()) return;

    const newCircle = {
      id: `circle-${Date.now()}`,
      title: newTitle.trim(),
      hostName: userProfile?.fullName || 'Student',
      hostCourse: userProfile?.course || 'Student Mentor',
      skill: newSkill.trim(),
      venue: newVenue.trim(),
      dayTime: newDayTime.trim(),
      maxSeats: 8,
      members: [userEmail],
      description: newDesc.trim() || 'Weekly peer study and skill-sharing circle.',
    };

    const updated = [newCircle, ...circles];
    setCircles(updated);
    try {
      localStorage.setItem('skillswap_circles', JSON.stringify(updated));
    } catch {}

    setShowHostForm(false);
    setNewTitle('');
    setNewSkill('');
    setNewDesc('');
    toast.success('Circle saved on this device');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 my-8">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Users size={18} />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Study Circles
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saved on this device only. Other students can't see your circles.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHostForm((prev) => !prev)}
              type="button"
              className="inline-flex shrink-0 items-center whitespace-nowrap gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700 transition"
            >
              <Plus size={14} /> {showHostForm ? 'View Circles' : 'Add a Circle'}
            </button>
            <button
              onClick={onClose}
              type="button"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6">
          {showHostForm ? (
            <form onSubmit={handleCreateCircle} className="space-y-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                Create a New Study Circle
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Circle Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekly Python Hackers & Problem Solving"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Primary Skill</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Python, UI/UX"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Campus Venue</label>
                  <input
                    type="text"
                    required
                    value={newVenue}
                    onChange={(e) => setNewVenue(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Schedule / Day</label>
                <input
                  type="text"
                  required
                  value={newDayTime}
                  onChange={(e) => setNewDayTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Description & Goals</label>
                <textarea
                  rows={2}
                  placeholder="What will members work on together?"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHostForm(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-black text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow"
                >
                  Save Circle
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {circles.map((circle) => {
                const isJoined = circle.members.includes(userEmail);
                const seatsLeft = circle.maxSeats - circle.members.length;
                return (
                  <div
                    key={circle.id}
                    className="rounded-2xl border border-slate-200 p-4 transition hover:border-emerald-300 dark:border-slate-800 dark:hover:border-emerald-800/60"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                            {circle.skill}
                          </span>
                          {SAMPLE_IDS.has(circle.id) && (
                            <span className="whitespace-nowrap rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-black text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                              Sample circle
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            Host: <strong className="text-slate-700 dark:text-slate-200">{circle.hostName}</strong> ({circle.hostCourse})
                          </span>
                        </div>
                        <h4 className="mt-1 text-sm font-black text-slate-900 dark:text-white">
                          {circle.title}
                        </h4>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {circle.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            {circle.members.length}/{circle.maxSeats} Members
                          </p>
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            {seatsLeft > 0 ? `${seatsLeft} seats open` : 'Circle Full'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleRsvp(circle.id)}
                          className={`rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
                            isJoined
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isJoined ? 'Joined ✓' : 'Join Circle'}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin size={13} className="text-slate-400" /> {circle.venue}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={13} className="text-slate-400" /> {circle.dayTime}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudyCirclesModal;
