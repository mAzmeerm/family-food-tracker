import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { House, MapPin, Plus, Users, Utensils } from 'lucide-react';

const LINKS = [
  { name: 'Home', path: '/', icon: House },
  { name: 'Map', path: '/map', icon: MapPin },
  { name: 'Add', path: '/add-restaurant', icon: Plus },
  { name: 'Family', path: '/family', icon: Users },
];

export const TopNav: React.FC = () => (
  <header className="sticky top-0 z-40 hidden border-b border-hairline bg-white md:block">
    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
      <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
        <span className="grid size-9 place-items-center rounded-xl bg-brand text-white">
          <Utensils className="size-5" aria-hidden="true" />
        </span>
        Family Food Tracker
      </Link>
      <nav aria-label="Main" className="flex gap-1">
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
    aria-label="Main"
    className="sticky bottom-0 z-40 grid grid-cols-4 border-t border-hairline bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
  >
    {LINKS.map(({ name, path, icon: Icon }) => (
      <NavLink
        key={path}
        to={path}
        className="grid min-h-16 place-content-center justify-items-center gap-0.5 text-sm font-semibold text-muted -outline-offset-3 aria-[current=page]:text-brand"
      >
        <Icon className="size-6" aria-hidden="true" />
        {name}
      </NavLink>
    ))}
  </nav>
);
