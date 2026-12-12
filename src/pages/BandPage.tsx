import { Link, NavLink, useParams } from 'react-router';
import { summarizeYears } from '../api/archive';
import { useCollection } from '../api/queries';
import type { Show } from '../api/types';
import { getBand, type Band } from '../config/bands';
import { ErrorState, Skeleton } from '../components/Status';
import { formatShowDate } from '../lib/format';
import { NotFoundPage } from './NotFoundPage';

export function BandPage() {
  const { bandSlug, year } = useParams();
  const band = getBand(bandSlug);
  if (!band) return <NotFoundPage />;
  return <BandBrowser key={band.slug} band={band} year={year ? Number(year) : undefined} />;
}

function BandBrowser({ band, year }: { band: Band; year?: number }) {
  const { data: shows, error, isPending, refetch } = useCollection(band);
  const years = shows ? summarizeYears(shows) : [];
  const yearShows = shows && year ? shows.filter((s) => s.year === year) : [];

  return (
    <div>
      <div className={`rounded-3xl bg-gradient-to-br ${band.accent} p-6 text-white sm:p-8`}>
        <h1 className="text-3xl font-black tracking-tight">{band.name}</h1>
        <p className="mt-1 text-white/80">
          {shows ? `${shows.length.toLocaleString()} shows on the Internet Archive` : band.tagline}
        </p>
      </div>

      <section className="mt-6" aria-labelledby="years-heading">
        <h2 id="years-heading" className="sr-only">
          Years
        </h2>
        {isPending ? (
          <Skeleton rows={2} />
        ) : error ? (
          <ErrorState
            title="Couldn't load shows from archive.org"
            error={error}
            onRetry={() => refetch()}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {years.map((y) => (
              <NavLink
                key={y.year}
                to={`/${band.slug}/${y.year}`}
                className={({ isActive }) =>
                  `rounded-full border px-3.5 py-1.5 text-sm font-semibold tabular-nums transition ${
                    isActive
                      ? 'border-transparent bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                      : 'border-zinc-300 hover:border-zinc-900 dark:border-zinc-700 dark:hover:border-white'
                  }`
                }
              >
                {y.year}
                <span className="ml-1.5 font-normal opacity-60">{y.showCount}</span>
              </NavLink>
            ))}
          </div>
        )}
      </section>

      {shows && (
        <section className="mt-8">
          {year === undefined ? (
            <p className="text-zinc-500 dark:text-zinc-400">Pick a year to see its shows.</p>
          ) : yearShows.length === 0 ? (
            <p className="text-zinc-500 dark:text-zinc-400">No shows from {year} on archive.org.</p>
          ) : (
            <>
              <h2 className="mb-3 text-xl font-bold">
                {year} <span className="font-normal text-zinc-500">· {yearShows.length} shows</span>
              </h2>
              <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
                {yearShows.map((show) => (
                  <ShowRow key={show.date} band={band} show={show} />
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}

function ShowRow({ band, show }: { band: Band; show: Show }) {
  const best = show.recordings[0]!;
  const sources = show.recordings.length;
  return (
    <li>
      <Link
        to={`/${band.slug}/show/${best.identifier}`}
        className="flex items-center gap-4 px-4 py-3 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
      >
        <time dateTime={show.date} className="w-24 shrink-0 text-sm font-semibold tabular-nums">
          {formatShowDate(show.date, 'short')}
        </time>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{show.venue ?? 'Unknown venue'}</span>
          {show.location && (
            <span className="block truncate text-sm text-zinc-500 dark:text-zinc-400">
              {show.location}
            </span>
          )}
        </span>
        {sources > 1 && (
          <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {sources} sources
          </span>
        )}
      </Link>
    </li>
  );
}
