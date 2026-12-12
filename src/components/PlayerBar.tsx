import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { formatShowDate, formatTime } from '../lib/format';
import { useCurrentTrack, usePlayer } from '../store/player';
import { NextIcon, PauseIcon, PlayIcon, PrevIcon } from './Icons';

/** Fixed player at the bottom of the page. Owns the single <audio> element. */
export function PlayerBar() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const track = useCurrentTrack();
  const { show, isPlaying, index, queue, toggle, next, previous, setPlaying } = usePlayer();
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState<number>();
  const [error, setError] = useState(false);
  // True while a new source loads: browsers may fire "pause" during the switch,
  // which must not be mistaken for the listener pausing.
  const switching = useRef(false);

  // Load a new source when the track changes.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    setTime(0);
    setDuration(track.duration);
    setError(false);
    switching.current = true;
    audio.src = track.url;
  }, [track]);

  // Keep the element in step with the store's play state.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (isPlaying && audio.paused) {
      audio.play().catch((e: unknown) => {
        // Autoplay can be blocked until the user interacts; that's not an error.
        if (!(e instanceof DOMException && e.name === 'AbortError')) setPlaying(false);
      });
    } else if (!isPlaying && !audio.paused) {
      audio.pause();
    }
  }, [isPlaying, track, setPlaying]);

  const restartOrPrevious = () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) audio.currentTime = 0;
    else previous();
  };

  const seek = (value: number) => {
    if (audioRef.current) audioRef.current.currentTime = value;
    setTime(value);
  };

  const max = duration ?? 0;

  return (
    <>
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onDurationChange={(e) =>
          Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)
        }
        onPlaying={() => {
          switching.current = false;
          setPlaying(true);
        }}
        onPause={(e) => {
          if (!switching.current && !e.currentTarget.ended) setPlaying(false);
        }}
        onEnded={next}
        onError={() => track && setError(true)}
      />
      {track && show && (
        <div
          role="region"
          aria-label="Player"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/90 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/90"
        >
          <div className="mx-auto grid max-w-5xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[1fr_minmax(0,28rem)] sm:gap-x-8">
            <div className="min-w-0">
              <p className="truncate font-semibold" data-testid="now-playing">
                {track.title}
              </p>
              <Link
                to={`/${show.bandSlug}/show/${show.identifier}`}
                className="block truncate text-sm text-zinc-500 hover:underline dark:text-zinc-400"
              >
                {show.bandName} · {formatShowDate(show.date)}
                {show.venue ? ` · ${show.venue}` : ''}
              </Link>
              {error && (
                <p className="text-xs text-red-600 dark:text-red-400">Couldn't load this track.</p>
              )}
            </div>

            <div className="flex items-center justify-center gap-2 sm:gap-4">
              <button
                type="button"
                onClick={restartOrPrevious}
                aria-label="Previous track"
                className="rounded-full p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <PrevIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={toggle}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="rounded-full bg-zinc-900 p-3 text-white shadow hover:scale-105 active:scale-95 dark:bg-white dark:text-zinc-900"
              >
                {isPlaying ? <PauseIcon className="h-5 w-5" /> : <PlayIcon className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={next}
                disabled={index + 1 >= queue.length}
                aria-label="Next track"
                className="rounded-full p-2 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800"
              >
                <NextIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="col-span-2 flex items-center gap-2 text-xs tabular-nums text-zinc-500 sm:col-span-1 sm:col-start-2 dark:text-zinc-400">
              <span className="w-12 text-right">{formatTime(time)}</span>
              <input
                type="range"
                min={0}
                max={max}
                step={1}
                value={Math.min(time, max)}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek"
                className="h-1 flex-1 cursor-pointer accent-violet-600"
              />
              <span className="w-12">{formatTime(duration)}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
