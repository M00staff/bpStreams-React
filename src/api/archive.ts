import type { Recording, Show, ShowDetails, Track, YearSummary } from './types';

const ARCHIVE = 'https://archive.org';

export class NotFoundError extends Error {}

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`archive.org responded ${res.status}`);
  return res.json();
}

// ---------------------------------------------------------------- helpers

type Raw = Record<string, unknown>;

/** archive.org fields can be a string, an array of strings, or missing. */
function str(value: unknown): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  if (typeof v !== 'string') return undefined;
  const trimmed = v.trim();
  return trimmed === '' ? undefined : trimmed;
}

function num(value: unknown): number | undefined {
  const v = typeof value === 'string' ? Number.parseFloat(value) : value;
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

const ISO_DATE = /(\d{4}-\d{2}-\d{2})/;

/** Find a YYYY-MM-DD date in the date field, falling back to the identifier. */
export function extractDate(date: unknown, identifier: string): string | undefined {
  return str(date)?.match(ISO_DATE)?.[1] ?? identifier.match(ISO_DATE)?.[1];
}

/** The venue field sometimes already includes the city ("Royale, Boston, MA"). */
function venueAndLocation(venue?: string, location?: string) {
  if (venue && location && venue.toLowerCase().includes(location.toLowerCase())) {
    return {
      venue:
        venue
          .slice(0, venue.toLowerCase().lastIndexOf(location.toLowerCase()))
          .replace(/[,\s]+$/, '') || venue,
      location,
    };
  }
  return { venue, location };
}

// ------------------------------------------------------------- collection

const SEARCH_FIELDS = [
  'identifier',
  'date',
  'year',
  'title',
  'venue',
  'coverage',
  'source',
  'downloads',
  'avg_rating',
  'num_reviews',
];

export function collectionUrl(collection: string): string {
  const params = new URLSearchParams({
    q: `collection:${collection}`,
    rows: '10000',
    page: '1',
    output: 'json',
  });
  for (const f of SEARCH_FIELDS) params.append('fl[]', f);
  params.append('sort[]', 'date asc');
  return `${ARCHIVE}/advancedsearch.php?${params}`;
}

export function parseRecordings(json: unknown): Recording[] {
  const docs = (json as { response?: { docs?: Raw[] } })?.response?.docs ?? [];
  const recordings: Recording[] = [];
  for (const doc of docs) {
    const identifier = str(doc.identifier);
    if (!identifier) continue;
    const date = extractDate(doc.date, identifier);
    if (!date) continue;
    recordings.push({
      identifier,
      date,
      year: Number(date.slice(0, 4)),
      title: str(doc.title) ?? identifier,
      ...venueAndLocation(str(doc.venue), str(doc.coverage)),
      source: str(doc.source),
      downloads: num(doc.downloads) ?? 0,
      avgRating: num(doc.avg_rating),
      numReviews: num(doc.num_reviews) ?? 0,
    });
  }
  return recordings;
}

/** Group recordings into shows (one per date), oldest first. */
export function groupShows(recordings: Recording[]): Show[] {
  const byDate = new Map<string, Recording[]>();
  for (const r of recordings) {
    const list = byDate.get(r.date);
    if (list) list.push(r);
    else byDate.set(r.date, [r]);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, recs]) => {
      const sorted = [...recs].sort((a, b) => b.downloads - a.downloads);
      const withVenue = sorted.find((r) => r.venue) ?? sorted[0];
      return {
        date,
        year: Number(date.slice(0, 4)),
        venue: withVenue?.venue,
        location: sorted.find((r) => r.location)?.location,
        recordings: sorted,
      };
    });
}

export function summarizeYears(shows: Show[]): YearSummary[] {
  const counts = new Map<number, number>();
  for (const s of shows) counts.set(s.year, (counts.get(s.year) ?? 0) + 1);
  return [...counts.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, showCount]) => ({ year, showCount }));
}

export async function fetchCollection(collection: string, signal?: AbortSignal): Promise<Show[]> {
  return groupShows(parseRecordings(await getJson(collectionUrl(collection), signal)));
}

// ------------------------------------------------------------------ shows

/** Lower is better. Anything not listed is not streamable in every browser. */
const FORMAT_RANK: Record<string, number> = {
  'VBR MP3': 0,
  MP3: 1,
  '128Kbps MP3': 2,
  '64Kbps MP3': 3,
  'Ogg Vorbis': 4,
};

function formatRank(file: Raw): number | undefined {
  const format = str(file.format);
  if (format && format in FORMAT_RANK) return FORMAT_RANK[format];
  const name = str(file.name)?.toLowerCase() ?? '';
  if (name.endsWith('.mp3')) return 5;
  if (name.endsWith('.ogg')) return 6;
  return undefined;
}

/** "11:09", "1:02:03" or "664.61" → seconds */
export function parseDuration(value: unknown): number | undefined {
  const s = str(value);
  if (!s) return undefined;
  if (s.includes(':')) {
    const parts = s.split(':').map(Number);
    if (parts.some((p) => !Number.isFinite(p))) return undefined;
    return parts.reduce((total, p) => total * 60 + p, 0);
  }
  return num(s);
}

const SEGUE = /\s*(?:->|-?>|→)\s*$/;

function stripExtension(name: string): string {
  return name.replace(/^.*\//, '').replace(/\.[^.]+$/, '');
}

export function downloadUrl(identifier: string, fileName: string): string {
  const path = fileName.split('/').map(encodeURIComponent).join('/');
  return `${ARCHIVE}/download/${encodeURIComponent(identifier)}/${path}`;
}

/**
 * Pick one streamable file per original track (archive.org usually derives
 * both an MP3 and an OGG from each lossless file), then order by track number.
 */
export function parseTracks(identifier: string, files: Raw[]): Track[] {
  const best = new Map<string, { file: Raw; rank: number; title?: string; track?: number }>();

  for (const file of files) {
    const rank = formatRank(file);
    const name = str(file.name);
    if (rank === undefined || !name) continue;
    const key = stripExtension(str(file.original) ?? name);
    const title = str(file.title);
    const track = num(str(file.track)?.split('/')[0]);
    const current = best.get(key);
    if (!current || rank < current.rank) {
      // Derived copies often lack metadata the other copy has; keep it.
      best.set(key, { file, rank, title: title ?? current?.title, track: track ?? current?.track });
    } else {
      current.title ??= title;
      current.track ??= track;
    }
  }

  return [...best.values()]
    .map(({ file, title, track }) => {
      const fileName = str(file.name)!;
      const raw = title ?? stripExtension(fileName);
      return {
        title: raw.replace(SEGUE, ''),
        segue: SEGUE.test(raw),
        trackNumber: track,
        fileName,
        url: downloadUrl(identifier, fileName),
        duration: parseDuration(file.length),
      };
    })
    .sort((a, b) => {
      if (
        a.trackNumber !== undefined &&
        b.trackNumber !== undefined &&
        a.trackNumber !== b.trackNumber
      ) {
        return a.trackNumber - b.trackNumber;
      }
      return a.fileName.localeCompare(b.fileName, undefined, { numeric: true });
    });
}

export function parseShowDetails(identifier: string, json: unknown): ShowDetails {
  const data = json as { metadata?: Raw; files?: Raw[] };
  if (!data?.metadata) throw new NotFoundError(`No archive.org item named "${identifier}"`);
  const m = data.metadata;
  return {
    identifier,
    title: str(m.title) ?? identifier,
    date: extractDate(m.date, identifier) ?? '',
    ...venueAndLocation(str(m.venue), str(m.coverage)),
    source: str(m.source),
    taper: str(m.taper),
    lineage: str(m.lineage),
    tracks: parseTracks(identifier, data.files ?? []),
  };
}

export async function fetchShow(identifier: string, signal?: AbortSignal): Promise<ShowDetails> {
  const json = await getJson(`${ARCHIVE}/metadata/${encodeURIComponent(identifier)}`, signal);
  return parseShowDetails(identifier, json);
}
