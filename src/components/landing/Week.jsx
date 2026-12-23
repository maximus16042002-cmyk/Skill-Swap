import React from 'react';
import Avatar from '../ui/Avatar';

const Step = ({ way, fill, day, title, children }) => {
  const look = { get: 'bg-get text-get-on', give: 'bg-give text-give-on', open: 'step-open' }[fill];
  const place = { in: 'step-in sm:mr-auto', out: 'step-out sm:ml-auto', both: 'step-both sm:mx-auto' }[way];
  return (
    <li className={`step ${look} ${place} sm:w-[78%]`}>
      <p className="text-[1.375rem] font-bold leading-tight sm:text-2xl">{day}: {title}</p>
      <p className={`mt-1 max-w-[36rem] text-base sm:text-lg sm:leading-snug ${fill === 'open' ? 'text-muted' : ''}`}>{children}</p>
    </li>
  );
};

/** One example week. Arrows run between the two people who are swapping. */
const Week = () => (
  <section id="how-it-works" className="py-16 sm:py-24" aria-labelledby="week-title">
    <div className="wrap">
      <h2 id="week-title" className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3.25rem]">How a swap goes</h2>
      <p className="mt-4 max-w-[40rem] text-lg text-muted sm:text-xl">One week, from your first request to a review. Pooja is an example.</p>

      <div className="relative mt-9 sm:mt-12 lg:px-10">
        <div className="flex items-center justify-between text-xl font-bold" aria-hidden="true">
          <span className="flex items-center gap-3"><Avatar name="Pooja Hegde" avatarId="orchid" size="md" />Pooja</span>
          <span className="flex items-center gap-3">You<Avatar name="You" avatarId="mint" size="md" /></span>
        </div>
        <ol className="mt-4 space-y-2 sm:space-y-2.5">
          <Step way="out" fill="open" day="Monday" title="you ask">Choose what you’d teach and what you want to learn, and send Pooja a request.</Step>
          <Step way="in" fill="open" day="Tuesday" title="Pooja says yes">A chat opens between you. Pooja could also have said no, and that’s fine.</Step>
          <Step way="out" fill="give" day="Thursday" title="you teach Python">4:30 in the Central Library. You agreed on the time and place together.</Step>
          <Step way="in" fill="get" day="Friday" title="Pooja teaches you Figma">Same place, same time. Now it’s even.</Step>
          <Step way="both" fill="open" day="Saturday" title="you review each other">Reviews open once you’ve both marked the session done.</Step>
        </ol>
      </div>
    </div>
  </section>
);

export default Week;
