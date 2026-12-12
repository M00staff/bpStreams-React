import { useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { bands } from '../config/bands';
import { lyrics } from '../data/lyrics';
import { usePlayer } from '../store/player';
import { PlayerBar } from './PlayerBar';

export function Layout() {
  const hasPlayer = usePlayer((s) => s.queue.length > 0);
  const [lyric] = useState(() => lyrics[Math.floor(Math.random() * lyrics.length)]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-zinc-50/80 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-black tracking-tight">
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            <span className="text-lg">bpStreams</span>
          </Link>
          <nav
            className="ml-auto flex gap-0.5 text-sm whitespace-nowrap sm:gap-1"
            aria-label="Bands"
          >
            {bands.map((b) => (
              <NavLink
                key={b.slug}
                to={`/${b.slug}`}
                className={({ isActive }) =>
                  `rounded-full px-2.5 py-1.5 font-medium transition sm:px-3 ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                      : 'text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`
                }
              >
                {b.name.replace(/^The /, '')}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer
        className={`border-t border-zinc-200 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 ${hasPlayer ? 'pb-36 sm:pb-28' : ''}`}
      >
        <p className="mx-auto max-w-xl italic">“{lyric}”</p>
        <p className="mt-4">
          Recordings stream from the{' '}
          <a
            href="https://archive.org/details/etree"
            className="underline hover:text-zinc-900 dark:hover:text-white"
          >
            Internet Archive Live Music Archive
          </a>
          . Questions or site issues:{' '}
          <a
            href="mailto:MostafaSHabib@gmail.com"
            className="underline hover:text-zinc-900 dark:hover:text-white"
          >
            MostafaSHabib@gmail.com
          </a>
        </p>
      </footer>

      <PlayerBar />
      <ScrollRestoration />
    </div>
  );
}
