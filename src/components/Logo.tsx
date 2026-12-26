import React from 'react';

/** The app icon: a fried egg that is also a map pin. Keep in step with public/icon.svg. */
export const Logo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 100 100" className={`rounded-[22%] ${className}`} aria-hidden="true">
    <path d="M0 0h100v100H0z" fill="#c23a05" />
    <path d="M50 84C44 70 24 62 24 42C24 26 36 17 50 18C66 16 77 27 76 42C75 62 56 70 50 84z" fill="#fff" />
    <circle cx="51" cy="41" r="13.5" fill="#ffb81c" />
    <path d="M43 38a9 9 0 0 1 7-6" fill="none" stroke="#ffe39a" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);
