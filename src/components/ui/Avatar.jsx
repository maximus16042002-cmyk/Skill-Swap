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

/**
 * A student's initials on the colour they picked. Without a pick, the colour
 * comes from their uid.
 */
const Avatar = ({ name = '', avatarId, uid = '', size = 'md', className = '', title }) => {
  const preset = getAvatarPreset(avatarId, uid || name);
  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold leading-none text-ink-950 ${SIZES[size] || SIZES.md} ${className}`}
      style={{ backgroundColor: preset.color }}
      title={title || name}
      aria-hidden={!title}
    >
      {getInitials(name)}
    </span>
  );
};

export default Avatar;
