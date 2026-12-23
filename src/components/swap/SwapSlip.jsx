import React from 'react';
import { joinWords } from '../../utils/format';

const TEXT = {
  sm: { who: 'text-sm', what: 'text-base', half: 'min-h-[42px]' },
  md: { who: 'text-[15px]', what: 'text-lg', half: 'min-h-[48px]' },
  lg: { who: 'text-base', what: 'text-2xl', half: 'min-h-[76px]' },
};

const Half = ({ side, fill, who, what, hint, size, max, stacked }) => {
  const t = TEXT[size] || TEXT.md;
  const open = what.length === 0;
  const tone = open ? 'open' : fill;
  const quiet = tone === 'solid' ? '' : side === 'get' ? 'text-get-text' : 'text-give-text';
  return (
    <p className={`slip-half slip-${side} ${t.half}`} data-fill={tone}>
      {open ? (
        <span className={`${t.who} leading-snug text-muted`}>{hint}</span>
      ) : (
        <span className={`min-w-0 flex-1 leading-tight ${stacked ? '' : 'flex items-baseline gap-x-2.5'}`}>
          <span className={`${t.who} ${quiet} ${stacked ? 'block' : 'max-w-[55%] shrink-0 [overflow-wrap:anywhere]'}`}>{who}</span>{' '}
          <span className={`${t.what} min-w-0 break-words font-bold`}>{joinWords(what, max)}</span>
        </span>
      )}
    </p>
  );
};

/**
 * One swap, both directions.
 *
 * The other person is on the left and you are on the right, so the coral arrow
 * brings a skill to you and the green arrow takes one back to them. The words
 * say the same thing, so nobody has to rely on colour.
 *
 * @param {string} them        their first name
 * @param {string[]} get       skills they teach you
 * @param {string[]} give      skills you teach them
 * @param {string} getHint     what to say when they teach nothing you want
 * @param {string} giveHint    what to say when you teach nothing they want
 * @param {'soft'|'solid'} fill
 * @param {boolean} joined     both people have said yes
 */
const SwapSlip = ({
  them = 'They',
  get = [],
  give = [],
  getHint = '',
  giveHint = '',
  getLabel,
  giveLabel,
  fill = 'soft',
  size = 'md',
  max = 3,
  stacked = false,
  joined = false,
  className = '',
}) => (
  <div className={`slip ${className}`} data-joined={joined}>
    <Half side="get" fill={fill} size={size} max={max} stacked={stacked} who={getLabel || `${them} teaches you`} what={get} hint={getHint} />
    <Half side="give" fill={fill} size={size} max={max} stacked={stacked} who={giveLabel || 'You teach'} what={give} hint={giveHint} />
  </div>
);

/** One direction only, for a single session. */
export const SwapArrow = ({ side, who, what, size = 'md', fill = 'solid', className = '' }) => (
  <div className={`slip slip-single ${className}`}>
    <Half side={side} fill={fill} size={size} max={3} who={who} what={[what]} />
  </div>
);

/** Same shape, still loading. */
export const SlipSkeleton = ({ className = '' }) => (
  <div className={`slip ${className}`} aria-hidden="true">
    <span className="slip-half slip-get skeleton min-h-[48px]" />
    <span className="slip-half slip-give skeleton min-h-[48px]" />
  </div>
);

export default SwapSlip;
