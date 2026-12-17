import React from 'react';

const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'FX';

const SIZES = { sm: 'h-9 w-9 text-sm', md: 'h-11 w-11 text-lg', lg: 'h-14 w-14 text-xl' };

// Member avatar made from initials, so it never depends on an external image.
const Avatar = ({ name, size = 'md', className = '' }) => (
  <div
    aria-hidden="true"
    className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-amber-600 font-heading text-black ${SIZES[size]} ${className}`}
  >
    {initialsOf(name)}
  </div>
);

export default Avatar;
