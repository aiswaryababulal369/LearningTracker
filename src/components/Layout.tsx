import { useLayoutEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { NewIcon, NotesIcon, ProfileIcon, TodayIcon } from './Icons';
import { PartuFace } from './Partu';
import { SyncBadge } from './SyncBadge';

const LINKS = [
  { to: '/', label: 'Today', Icon: TodayIcon },
  { to: '/new', label: 'New', Icon: NewIcon },
  { to: '/notes', label: 'Notes', Icon: NotesIcon },
  { to: '/profile', label: 'Profile', Icon: ProfileIcon },
];

export function Layout() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="glow min-h-dvh pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-(--bottom-space) pl-[env(safe-area-inset-left)]">
      <header className="mx-auto grid h-(--header) max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 sm:grid-cols-[1fr_auto_1fr] sm:px-8">
        <Link to="/" className="flex min-h-11 w-fit items-center gap-2.5 text-lg font-semibold tracking-wide uppercase">
          <PartuFace className="h-7 sm:h-8" />
          Partu
        </Link>

        {/* Wider screens: plain links in the middle, pills on the right. */}
        <nav aria-label="Main" className="hidden gap-2 sm:flex">
          {LINKS.slice(0, 3).map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center px-4 text-[0.95rem] ${isActive ? 'font-medium text-brand' : 'text-ink/85 hover:text-ink'}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-2">
          <SyncBadge />
          <NavLink to="/profile" className="btn btn-primary hidden gap-2 sm:inline-flex">
            <ProfileIcon className="size-4" />
            Profile
          </NavLink>
        </div>
      </header>

      <main><Outlet /></main>

      {/* Phones: a floating bar within thumb reach. */}
      <nav
        aria-label="Main"
        className="raised fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex rounded-full p-1.5 backdrop-blur-xl sm:hidden"
      >
        {LINKS.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[0.6875rem] font-medium ${
                isActive ? 'bg-brand/15 text-brand' : 'text-muted'}`}
          >
            <Icon className="size-5.5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** The width every screen shares. */
export function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-8 sm:pt-6">{children}</div>;
}
