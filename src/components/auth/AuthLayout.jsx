import React from 'react';
import PublicLayout from '../../layouts/PublicLayout';
import { usePageTitle } from '../../hooks/usePageTitle';

/** Two big arrows beside the form. They stay outlines until there is something to put on them. */
export const AuthSlip = ({ get, give, title, note, filled = false }) => {
  const half = `slip-half min-h-[9.5rem] text-[2.25rem] font-bold leading-[1.1] xl:min-h-[11rem] xl:text-[2.75rem] ${filled ? '' : 'text-muted'}`;
  const fill = filled ? 'solid' : 'open';
  return (
    <div className="hidden self-start lg:block">
      {title && <p className="mb-5 text-2xl font-bold [overflow-wrap:anywhere]">{title}</p>}
      <div className="slip gap-2 [--cut:4rem] [--shift:14%]">
        <p className={`${half} slip-get pl-8`} data-fill={fill}><span>{get}</span></p>
        <div className="bleed-right"><p className={`${half} slip-give pl-24`} data-fill={fill}><span>{give}</span></p></div>
      </div>
      {note && <p className="mt-5 max-w-md text-lg text-muted">{note}</p>}
    </div>
  );
};

/** Sign-in, sign-up and email check: the form on the left, one thing beside it on wide screens. */
const AuthLayout = ({ title, tab = title, intro, aside, children }) => {
  usePageTitle(tab);
  return (
    <PublicLayout minimal>
      <div className="wrap grid gap-x-16 gap-y-12 pb-20 pt-9 sm:pt-14 lg:grid-cols-[minmax(0,29rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] xl:gap-x-20">
        <div className="w-full max-w-[34rem]">
          <h1 className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3rem]">{title}</h1>
          {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}
          <div className="mt-7">{children}</div>
        </div>
        {aside}
      </div>
    </PublicLayout>
  );
};

export default AuthLayout;
