import React from 'react';
import { getAvatarPreset } from '../../utils/avatars';
import { getInitials } from '../../utils/format';

const SIZES = {
  xs: 'h-6 w-6 text-[11px]',
  sm: 'h-9 w-9 text-sm',
  md: 'h-11 w-11 text-base',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-16 w-16 text-xl',
  '2xl': 'h-24 w-24 text-3xl',
};

const DOT = {
  xs: 'h-2 w-2', sm: 'h-2.5 w-2.5', md: 'h-3 w-3', lg: 'h-3.5 w-3.5', xl: 'h-4 w-4', '2xl': 'h-5 w-5',
};

/**
 * A student's initials on the colour they picked. Without a pick, the colour
 * comes from their uid.
 */
const Avatar = ({ name = '', avatarId, uid = '', size = 'md', online = false, className = '', ring = false, title }) => {
  const preset = getAvatarPreset(avatarId, uid || name);
  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold leading-none text-ink-950 ${SIZES[size] || SIZES.md} ${ring ? 'ring-2 ring-paper' : ''} ${className}`}
      style={{ backgroundColor: preset.color }}
      title={title || name}
      aria-hidden={!title}
    >
      {getInitials(name)}
      {online && (
        <span className={`absolute bottom-0 right-0 rounded-full border-2 border-paper bg-emerald-500 ${DOT[size] || DOT.md}`} />
      )}
    </span>
  );
};

export const AvatarStack = ({ people = [], size = 'sm', max = 4 }) => {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((p) => (
        <Avatar key={p.uid || p.name} name={p.name || p.fullName} uid={p.uid} avatarId={p.avatar} size={size} ring />
      ))}
      {extra > 0 && (
        <span className={`inline-flex items-center justify-center rounded-full bg-sunk font-semibold text-ink ring-2 ring-paper ${SIZES[size]}`}>
          +{extra}
        </span>
      )}
    </div>
  );
};

export default Avatar;
