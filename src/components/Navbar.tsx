import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { List, Plus, Users } from 'lucide-react';
import { Logo } from './Logo';

const LINKS = [
  { name: 'Tempat', path: '/', icon: List },
  { name: 'Rekod', path: '/record', icon: Plus },
  { name: 'Keluarga', path: '/family', icon: Users },
];

export const TopNav: React.FC = () => (
  <header className="sticky top-0 z-40 hidden border-b border-hairline bg-white md:block">
    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
      <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
        <Logo className="size-9" />
        Jejak Makan
      </Link>
      <nav aria-label="Utama" className="flex gap-1">
        {LINKS.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className="flex min-h-11 items-center gap-2 rounded-xl px-4 font-semibold text-muted hover:bg-soft aria-[current=page]:text-brand"
          >
            <Icon className="size-5" aria-hidden="true" />
            {name}
          </NavLink>
        ))}
      </nav>
    </div>
  </header>
);

export const BottomNav: React.FC = () => (
  <nav
    aria-label="Utama"
    className="sticky bottom-0 z-40 grid grid-cols-3 border-t border-hairline bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
  >
    {LINKS.map(({ name, path, icon: Icon }) => (
      <NavLink
        key={path}
        to={path}
        className="grid min-h-16 place-content-center justify-items-center gap-0.5 text-sm font-semibold text-muted -outline-offset-3 aria-[current=page]:text-brand"
      >
        <span className={path === '/record' ? 'rounded-xl bg-brand px-4 py-0.5 text-white' : 'py-0.5'}>
          <Icon className="size-6" aria-hidden="true" />
        </span>
        {name}
      </NavLink>
    ))}
  </nav>
);
