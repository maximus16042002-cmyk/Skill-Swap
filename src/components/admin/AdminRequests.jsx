import React, { useState } from 'react';
import Button from '../common/Button';
import SearchBox from '../ui/SearchBox';
import SwapSlip from '../swap/SwapSlip';
import { EmptyState } from '../ui/primitives';
import { STATUS } from './status';
import { useToast } from '../../context/ToastContext';
import { adminOverrideSwapRequestStatus } from '../../services/firestoreService';
import { swapFromMySide } from '../../utils/swaps';
import { firstName, timeAgo, toMillis } from '../../utils/format';

const FILL = { accepted: 'solid' };

const AdminRequests = ({ data: { requests }, live, onChanged }) => {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const q = query.trim().toLowerCase();
  const list = requests
    .map((r) => ({ ...r, swap: swapFromMySide(r, r.senderId) }))
    .filter((r) => (status === 'all' || r.status === status)
      && [r.senderName, r.receiverName, ...r.swap.get, ...r.swap.give].join(' ').toLowerCase().includes(q))
    .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

  const override = async (r, next) => {
    setBusyId(r.id);
    try {
      await adminOverrideSwapRequestStatus(r.id, next);
      toast.info(`Changed to ${STATUS[next].label.toLowerCase()}`, { description: 'Only in this browser.' });
      await onChanged();
    } catch (err) {
      toast.error('Couldn’t change that', { description: err.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <SearchBox label="Search requests" value={query} onChange={setQuery} placeholder="Name or skill" className="sm:max-w-md" />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-8">
        <label className="flex w-fit items-center text-base text-muted">
          Show
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="min-h-11 cursor-pointer rounded-lg bg-page pl-1.5 pr-1 font-semibold text-ink">
            <option value="all">All ({requests.length})</option>
            {Object.entries(STATUS).map(([id, { label }]) => <option key={id} value={id}>{label} ({requests.filter((r) => r.status === id).length})</option>)}
          </select>
        </label>
        <p className="text-base text-muted">{live ? 'You can only look. The two students decide.' : 'Changes you make here stay in this browser.'}</p>
      </div>
      {list.length === 0 ? (
        <EmptyState title={requests.length ? 'Nothing matches that' : 'No requests yet'} />
      ) : (
        <ul className="match-list mt-2 border-t border-line">
          {list.map((r) => (
            <li key={r.id} className={`match-row border-b border-line py-6 ${live ? 'match-row-plain' : ''}`}>
              <div className="[grid-area:who]">
                <h2 className="text-lg leading-snug [overflow-wrap:anywhere]"><span className="font-bold">{r.senderName}</span> asked <span className="font-bold">{r.receiverName}</span></h2>
                <p className="mt-0.5 text-base leading-snug text-muted">
                  {(STATUS[r.status] || STATUS.pending).label}{r.adminOverridden && ', changed by an admin'}
                  <span className="block">Sent {timeAgo(r.createdAt)}</span>
                </p>
              </div>
              <SwapSlip
                className="[grid-area:slip]"
                get={r.swap.get}
                give={r.swap.give}
                getLabel={`${firstName(r.receiverName)} teaches`}
                giveLabel={`${firstName(r.senderName)} teaches`}
                getHint={`${firstName(r.senderName)} didn’t pick a skill to learn`}
                giveHint={`${firstName(r.senderName)} didn’t pick a skill to teach`}
                fill={FILL[r.status] || 'soft'}
                joined={r.status === 'accepted'}
              />
              {!live && (
                <div className="match-act">
                  {r.status !== 'accepted' && <Button variant="outline" disabled={busyId === r.id} onClick={() => override(r, 'accepted')}>Accept</Button>}
                  {r.status !== 'rejected' && <Button variant="outline" disabled={busyId === r.id} onClick={() => override(r, 'rejected')}>Decline</Button>}
                  {r.status !== 'pending' && <Button variant="ghost" disabled={busyId === r.id} onClick={() => override(r, 'pending')}>Reset</Button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminRequests;
