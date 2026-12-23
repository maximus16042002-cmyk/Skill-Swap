import React from 'react';
import { ALLOWED_EMAIL_HINT } from '../../utils/constants';

const ITEMS = [
  ['Is it only for one college?', 'No. It started at Mount Carmel in Bengaluru and is now open to any college. You can still show only students from yours.'],
  ['How do I know they’re students?', `Everyone signs up with a college email ending in ${ALLOWED_EMAIL_HINT}, and confirms it. Your college comes from that address, so nobody can type in a different one.`],
  ['What does it cost?', 'Nothing. There’s no payment anywhere in the app.'],
  ['What if I don’t want to swap with someone?', 'Decline the request. Nobody can message you until you’ve said yes.'],
];

const Questions = () => (
  <section className="py-16 sm:py-24" aria-labelledby="questions-title">
    <div className="wrap grid gap-9 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
      <h2 id="questions-title" className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3.25rem]">Before you sign up</h2>
      <dl className="space-y-8">
        {ITEMS.map(([q, a]) => (
          <div key={q} className="border-t border-line pt-6 first:border-0 first:pt-0 lg:first:pt-1.5">
            <dt className="text-[1.375rem] font-bold leading-tight sm:text-2xl">{q}</dt>
            <dd className="mt-2 max-w-[40rem] text-lg text-muted">{a}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default Questions;
