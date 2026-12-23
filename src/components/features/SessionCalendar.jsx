import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import SessionRow from './SessionRow';
import Button from '../common/Button';
import { useAppData } from '../../context/AppDataContext';
import { buildMonthGrid, isUnanswered, whoTeaches } from '../../utils/sessions';
import { dayLabel, isSameDay, pluralize, toMillis } from '../../utils/format';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FILL = { proposed: 'open', confirmed: 'solid', completed: 'soft' };

/** One session on a day: the same arrow, very small. Its skill shows where there is room. */
const Mark = ({ side, fill, children }) => (
  <span className={`slip-half slip-${side} block h-2.5 w-full py-0 text-sm font-semibold leading-5 [--cut:7px] sm:h-6 ${side === 'get' ? 'pl-1.5 pr-2.5' : 'pl-2.5 pr-1.5'}`} data-fill={fill}>
    <span className="hidden truncate sm:block">{children}</span>
  </span>
);

const SessionCalendar = ({ sessions, onReview }) => {
  const { uid, me, requests } = useAppData();
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(() => new Date());

  const grid = useMemo(() => buildMonthGrid(cursor.getFullYear(), cursor.getMonth()), [cursor]);
  const weeks = [0, 1, 2, 3, 4, 5].map((n) => grid.slice(n * 7, n * 7 + 7)).filter((week) => week.some((d) => d.getMonth() === cursor.getMonth()));
  const onDay = (day) => sessions
    .filter((s) => !['declined', 'cancelled'].includes(s.status) && !isUnanswered(s) && isSameDay(s.scheduledAt, day))
    .sort((a, b) => toMillis(a.scheduledAt) - toMillis(b.scheduledAt));
  const shift = (by) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + by, 1));
  const today = () => {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(now);
  };
  const chosen = onDay(selected);
  const month = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <section aria-label={month}>
        <div className="flex items-center gap-1">
          <h2 className="mr-auto text-2xl font-bold sm:text-3xl">{month}</h2>
          <Button variant="ghost" size="icon" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={22} /></Button>
          <Button variant="outline" onClick={today}>Today</Button>
          <Button variant="ghost" size="icon" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={22} /></Button>
        </div>
        <div className="mt-4 grid grid-cols-7 text-[15px] text-muted" aria-hidden="true">
          {WEEKDAYS.map((d) => <span key={d} className="pb-1.5 pl-1.5">{d}</span>)}
        </div>
        <div className="[--slip-bg:var(--page)]">
          {weeks.map((week) => (
            <div key={week[0].toISOString()} className="grid grid-cols-7 border-t border-line last:border-b">
              {week.map((d) => {
                const items = onDay(d);
                const isToday = isSameDay(d, new Date());
                const inMonth = d.getMonth() === cursor.getMonth();
                return (
                  <button
                    key={d.toISOString()}
                    type="button"
                    onClick={() => setSelected(d)}
                    aria-pressed={isSameDay(d, selected)}
                    aria-label={`${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${items.length ? `, ${items.map((s) => s.skill).join(', ')}` : ''}`}
                    className={`flex min-h-[4.5rem] min-w-0 flex-col items-stretch gap-1 p-1 text-left -outline-offset-2 sm:min-h-[6.25rem] sm:p-1.5 ${isSameDay(d, selected) ? 'bg-sunk' : 'hover:bg-ink/5'}`}
                  >
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-base tabular-nums ${isToday ? 'bg-ink font-bold text-page' : inMonth ? 'font-semibold' : 'text-muted'}`}>{d.getDate()}</span>
                    {items.slice(0, 2).map((s) => (
                      <Mark key={s.id} side={whoTeaches(s, { ...me, uid }, requests) === 'me' ? 'give' : 'get'} fill={FILL[s.status] || 'soft'}>{s.skill}</Mark>
                    ))}
                    {items.length > 2 && <span className="pl-1 text-sm text-muted">+{items.length - 2}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted [--slip-bg:var(--page)]">
          {[['get', 'solid', 'They teach you'], ['give', 'solid', 'You teach'], ['get', 'open', 'Not confirmed yet']].map(([side, fill, label]) => (
            <li key={label} className="flex items-center gap-2"><span className="w-8"><Mark side={side} fill={fill} /></span>{label}</li>
          ))}
        </ul>
      </section>

      <section aria-label={dayLabel(selected)}>
        <h2 className="text-2xl font-bold">{dayLabel(selected)}</h2>
        {chosen.length ? (
          <ul className="match-list mt-3 border-t border-line" aria-label={pluralize(chosen.length, 'session')}>
            {chosen.map((s) => <SessionRow key={s.id} session={s} onReview={onReview} />)}
          </ul>
        ) : <p className="mt-2 text-lg text-muted">Nothing planned.</p>}
      </section>
    </div>
  );
};

export default SessionCalendar;
