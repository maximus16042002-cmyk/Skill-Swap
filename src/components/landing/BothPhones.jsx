import React from 'react';
import Avatar from '../ui/Avatar';
import SwapSlip from '../swap/SwapSlip';

const CHAT = [
  { from: 'pooja', text: 'Yes! When do you want to start?' },
  { from: 'ananya', text: 'Library on Thursday, 4:30? We can do Python basics first.' },
  { from: 'pooja', text: 'Works for me. I’ll bring my laptop.' },
];

const Phone = ({ owner, partner, avatarId, get, give }) => (
  <figure className="mx-auto flex w-full max-w-[25rem] flex-col">
    <figcaption className="mb-3 text-center text-xl font-bold">What {owner} sees</figcaption>
    <div className="on-paper flex flex-1 flex-col overflow-hidden rounded-[28px] border border-edge bg-paper">
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <Avatar name={partner} avatarId={avatarId} size="sm" />
        <p className="text-lg font-bold">{partner}</p>
      </div>
      <div className="p-5">
        <SwapSlip them={partner.split(' ')[0]} get={get} give={give} fill="solid" joined size="sm" />
        <p className="mt-4 text-base"><span className="font-bold">Thursday, 4:30 pm</span><br /><span className="text-muted">Central Library, 1 hour</span></p>
      </div>
      <div className="flex-1 space-y-2 border-t border-line bg-page px-5 py-5">
        {CHAT.map((m) => {
          const mine = m.from === owner.toLowerCase();
          return (
            <p key={m.text} className={`w-fit max-w-[85%] rounded-xl px-3.5 py-2 text-base leading-snug ${mine ? 'ml-auto bg-ink text-page' : 'border border-line bg-paper'}`}>
              {m.text}
            </p>
          );
        })}
      </div>
    </div>
  </figure>
);

/** The same swap from each side, so the two colours explain themselves. */
const BothPhones = () => (
  <section className="border-t border-line py-16 sm:py-24" aria-labelledby="phones-title">
    <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
      <div className="lg:pt-10">
        <h2 id="phones-title" className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3.25rem]">Same swap, two phones</h2>
        <p className="mt-4 text-lg text-muted sm:text-xl">
          <span className="font-semibold text-get-text">Coral is what you learn.</span>{' '}
          <span className="font-semibold text-give-text">Green is what you teach.</span>{' '}
          So Pooja’s colours are the other way round from Ananya’s.
        </p>
        <p className="mt-4 text-lg text-muted">The chat, the time and the place stay together, and either of you can cancel a session that no longer works.</p>
      </div>
      <div className="grid gap-10 md:grid-cols-2 md:gap-6">
        <Phone owner="Pooja" partner="Ananya Sharma" avatarId="mint" get={['Python']} give={['Figma']} />
        <Phone owner="Ananya" partner="Pooja Hegde" avatarId="orchid" get={['Figma']} give={['Python']} />
      </div>
    </div>
  </section>
);

export default BothPhones;
