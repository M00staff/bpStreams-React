import { Link, useNavigate, useParams } from 'react-router';
import { NotFoundError } from '../api/archive';
import { useCollection, useShow } from '../api/queries';
import type { ShowDetails, Track } from '../api/types';
import { getBand, type Band } from '../config/bands';
import {
  ChevronLeftIcon,
  EqualizerIcon,
  ExternalIcon,
  PauseIcon,
  PlayIcon,
} from '../components/Icons';
import { ErrorState, Skeleton } from '../components/Status';
import { formatShowDate, formatTime } from '../lib/format';
import { usePlayer } from '../store/player';
import { NotFoundPage } from './NotFoundPage';

export function ShowPage() {
  const { bandSlug, identifier } = useParams();
  const band = getBand(bandSlug);
  if (!band || !identifier) return <NotFoundPage />;
  return <ShowView band={band} identifier={identifier} />;
}

function ShowView({ band, identifier }: { band: Band; identifier: string }) {
  const { data: show, error, isPending, refetch } = useShow(identifier);
  const year = show?.date.slice(0, 4) ?? identifier.match(/(\d{4})-\d{2}-\d{2}/)?.[1];

  return (
    <div>
      <Link
        to={year ? `/${band.slug}/${year}` : `/${band.slug}`}
        className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
      >
        <ChevronLeftIcon className="h-4 w-4" />
        {band.name}
        {year ? ` · ${year}` : ''}
      </Link>

      <div className="mt-4">
        {isPending ? (
          <Skeleton rows={10} />
        ) : error ? (
          error instanceof NotFoundError ? (
            <ErrorState title="That recording doesn't exist on archive.org." />
          ) : (
            <ErrorState title="Couldn't load this show" error={error} onRetry={() => refetch()} />
          )
        ) : (
          <ShowContent band={band} show={show} />
        )}
      </div>
    </div>
  );
}

function ShowContent({ band, show }: { band: Band; show: ShowDetails }) {
  const { playShow, toggle, isPlaying, index, show: playing } = usePlayer();
  const isThisShow = playing?.identifier === show.identifier;
  const nowPlaying = {
    bandSlug: band.slug,
    bandName: band.name,
    identifier: show.identifier,
    date: show.date,
    venue: show.venue,
  };

  const playFrom = (i: number) => {
    if (isThisShow && i === index) toggle();
    else playShow(nowPlaying, show.tracks, i);
  };

  const totalSeconds = show.tracks.reduce((sum, t) => sum + (t.duration ?? 0), 0);

  return (
    <article>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p
            className={`bg-gradient-to-r ${band.accent} bg-clip-text text-sm font-bold uppercase tracking-wider text-transparent`}
          >
            {band.name}
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">
            {show.date ? formatShowDate(show.date) : show.title}
          </h1>
          <p className="mt-1 text-lg text-zinc-600 dark:text-zinc-300">
            {[show.venue, show.location].filter(Boolean).join(' · ') || show.title}
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {show.tracks.length} tracks{totalSeconds > 0 && ` · ${formatTime(totalSeconds)}`}
          </p>
        </div>
        {show.tracks.length > 0 && (
          <button
            type="button"
            onClick={() => (isThisShow ? toggle() : playFrom(0))}
            className="inline-flex items-center gap-2 self-start rounded-full bg-violet-600 px-5 py-2.5 font-semibold text-white shadow hover:bg-violet-700 sm:self-auto"
          >
            {isThisShow && isPlaying ? (
              <PauseIcon className="h-5 w-5" />
            ) : (
              <PlayIcon className="h-5 w-5" />
            )}
            {isThisShow && isPlaying ? 'Pause' : isThisShow ? 'Resume' : 'Play show'}
          </button>
        )}
      </header>

      <OtherSources band={band} show={show} />

      {show.tracks.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-zinc-200 p-6 text-zinc-500 dark:border-zinc-800">
          This recording has no files that can stream in a browser. Try another source or{' '}
          <a href={`https://archive.org/details/${show.identifier}`} className="underline">
            open it on archive.org
          </a>
          .
        </p>
      ) : (
        <ol className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          {show.tracks.map((track, i) => (
            <TrackRow
              key={track.fileName}
              track={track}
              position={i + 1}
              current={isThisShow && i === index}
              playing={isThisShow && i === index && isPlaying}
              onPlay={() => playFrom(i)}
            />
          ))}
        </ol>
      )}

      <details className="mt-6 rounded-2xl border border-zinc-200 p-4 text-sm dark:border-zinc-800">
        <summary className="cursor-pointer font-semibold">Recording details</summary>
        <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-[max-content_1fr]">
          {show.source && (
            <>
              <dt className="text-zinc-500">Source</dt>
              <dd>{show.source}</dd>
            </>
          )}
          {show.taper && (
            <>
              <dt className="text-zinc-500">Taper</dt>
              <dd>{show.taper}</dd>
            </>
          )}
          {show.lineage && (
            <>
              <dt className="text-zinc-500">Lineage</dt>
              <dd className="whitespace-pre-line">{show.lineage}</dd>
            </>
          )}
          <dt className="text-zinc-500">Identifier</dt>
          <dd className="break-all font-mono text-xs">{show.identifier}</dd>
        </dl>
        <a
          href={`https://archive.org/details/${show.identifier}`}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1 font-medium text-violet-600 hover:underline dark:text-violet-400"
        >
          View on archive.org <ExternalIcon className="h-4 w-4" />
        </a>
      </details>
    </article>
  );
}

function TrackRow({
  track,
  position,
  current,
  playing,
  onPlay,
}: {
  track: Track;
  position: number;
  current: boolean;
  playing: boolean;
  onPlay: () => void;
}) {
  return (
    <li className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
      <button
        type="button"
        onClick={onPlay}
        aria-current={current ? 'true' : undefined}
        className={`group flex w-full items-center gap-4 px-4 py-3 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60 ${
          current ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300' : ''
        }`}
      >
        <span className="flex w-6 justify-end text-sm tabular-nums text-zinc-400">
          {current ? (
            <EqualizerIcon playing={playing} />
          ) : (
            <>
              <span className="group-hover:hidden">{position}</span>
              <PlayIcon className="hidden h-4 w-4 group-hover:block" />
            </>
          )}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium">
          {track.title}
          {track.segue && (
            <span className="ml-1.5 text-zinc-400" aria-label="segues into">
              →
            </span>
          )}
        </span>
        <span className="text-sm tabular-nums text-zinc-500">{formatTime(track.duration)}</span>
      </button>
    </li>
  );
}

/** Other tapes of the same night, from the band's collection listing. */
function OtherSources({ band, show }: { band: Band; show: ShowDetails }) {
  const { data: shows } = useCollection(band);
  const navigate = useNavigate();
  const recordings = shows?.find((s) => s.date === show.date)?.recordings ?? [];
  if (recordings.length < 2) return null;

  return (
    <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
      <label htmlFor="source" className="text-sm font-semibold">
        {recordings.length} recordings of this show
      </label>
      <select
        id="source"
        value={show.identifier}
        onChange={(e) => navigate(`/${band.slug}/show/${e.target.value}`)}
        className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      >
        {recordings.map((r) => (
          <option key={r.identifier} value={r.identifier}>
            {r.source ? r.source.slice(0, 90) : r.identifier} — {r.downloads.toLocaleString()} plays
          </option>
        ))}
      </select>
    </div>
  );
}
