import React from 'react';
import { getAvatarPreset, avatarGradient } from '../../utils/avatars';
import { getInitials } from '../../utils/format';

const SIZES = {
  xs: 'w-6 h-6 text-[10px] rounded-lg',
  sm: 'w-8 h-8 text-xs rounded-xl',
  md: 'w-10 h-10 text-sm rounded-xl',
  lg: 'w-12 h-12 text-base rounded-2xl',
  xl: 'w-16 h-16 text-xl rounded-2xl',
  '2xl': 'w-24 h-24 text-3xl rounded-3xl',
};

const DOT = {
  xs: 'w-2 h-2', sm: 'w-2.5 h-2.5', md: 'w-3 h-3', lg: 'w-3.5 h-3.5', xl: 'w-4 h-4', '2xl': 'w-5 h-5',
};

/**
 * Gradient "aura" avatar with initials. Students choose a preset in their
 * profile; otherwise one is derived from their uid.
 */
const Avatar = ({ name = '', avatarId, uid = '', size = 'md', online = false, className = '', ring = false, title }) => {
  const preset = getAvatarPreset(avatarId, uid || name);
  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center font-black tracking-tight text-white shadow-md ${SIZES[size] || SIZES.md} ${ring ? 'ring-2 ring-white dark:ring-slate-900' : ''} ${className}`}
      style={{ backgroundImage: avatarGradient(preset) }}
      title={title || name}
      aria-hidden={!title}
    >
      <span className="drop-shadow-sm">{getInitials(name)}</span>
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-t from-black/10 to-white/20" />
      {online && (
        <span className={`absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900 ${DOT[size] || DOT.md}`} />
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
        <span className={`inline-flex items-center justify-center bg-slate-200 font-bold text-slate-600 ring-2 ring-white dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-900 ${SIZES[size]}`}>
          +{extra}
        </span>
      )}
    </div>
  );
};

export default Avatar;
