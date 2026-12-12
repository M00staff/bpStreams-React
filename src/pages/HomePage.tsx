import { Link } from 'react-router';
import { bands } from '../config/bands';

export function HomePage() {
  return (
    <div>
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
        Live shows, streaming free.
      </h1>
      <p className="mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">
        Pick a band, then a year and a night. Every recording comes from fans who taped the shows
        and shared them on the Internet Archive.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {bands.map((b) => (
          <Link
            key={b.slug}
            to={`/${b.slug}`}
            className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${b.accent} p-8 text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl`}
          >
            <h2 className="text-2xl font-black tracking-tight">{b.name}</h2>
            <p className="mt-1 text-white/80">{b.tagline}</p>
            <span className="mt-8 inline-block rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold backdrop-blur transition group-hover:bg-white/30">
              Browse shows →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
