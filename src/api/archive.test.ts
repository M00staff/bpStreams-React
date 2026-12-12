import { describe, expect, it } from 'vitest';
import {
  collectionUrl,
  extractDate,
  groupShows,
  parseDuration,
  parseRecordings,
  parseShowDetails,
  parseTracks,
  summarizeYears,
  NotFoundError,
} from './archive';

describe('extractDate', () => {
  it('reads the date field', () => {
    expect(extractDate('2008-11-11T00:00:00Z', 'x')).toBe('2008-11-11');
  });
  it('falls back to the identifier', () => {
    expect(extractDate(undefined, 'db2006-11-19.cmc6.mk4.flac16')).toBe('2006-11-19');
  });
  it('returns undefined when there is no date anywhere', () => {
    expect(extractDate(undefined, 'mystery-tape')).toBeUndefined();
  });
});

describe('parseDuration', () => {
  it.each([
    ['11:09', 669],
    ['1:02:03', 3723],
    ['664.61', 664.61],
    [undefined, undefined],
    ['garbage:xx', undefined],
  ])('%s → %s', (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });
});

describe('collectionUrl', () => {
  it('queries the whole collection with the needed fields', () => {
    const url = new URL(collectionUrl('DiscoBiscuits'));
    expect(url.searchParams.get('q')).toBe('collection:DiscoBiscuits');
    expect(url.searchParams.getAll('fl[]')).toContain('identifier');
    expect(url.searchParams.get('output')).toBe('json');
  });
});

describe('collection parsing', () => {
  const json = {
    response: {
      docs: [
        {
          identifier: 'db2025-12-30.a',
          date: '2025-12-30T00:00:00Z',
          title: 'A',
          venue: 'Royale, Boston, MA',
          coverage: 'Boston, MA',
          downloads: 100,
        },
        {
          identifier: 'db2025-12-30.b',
          date: '2025-12-30T00:00:00Z',
          title: 'B',
          venue: 'Royale',
          coverage: 'Boston, MA',
          downloads: 900,
        },
        { identifier: 'db2006-11-19.c', title: 'C', venue: ['Fox Theatre'], downloads: '50' },
        { identifier: 'no-date-anywhere', title: 'D' },
        { title: 'missing identifier' },
      ],
    },
  };

  it('normalizes recordings and drops undatable items', () => {
    const recs = parseRecordings(json);
    expect(recs.map((r) => r.identifier)).toEqual([
      'db2025-12-30.a',
      'db2025-12-30.b',
      'db2006-11-19.c',
    ]);
    expect(recs[0]).toMatchObject({
      date: '2025-12-30',
      year: 2025,
      venue: 'Royale',
      location: 'Boston, MA',
    });
    expect(recs[2]).toMatchObject({ date: '2006-11-19', venue: 'Fox Theatre', downloads: 50 });
  });

  it('groups by date, oldest show first, most-played source first', () => {
    const shows = groupShows(parseRecordings(json));
    expect(shows.map((s) => s.date)).toEqual(['2006-11-19', '2025-12-30']);
    expect(shows[1]!.recordings.map((r) => r.identifier)).toEqual([
      'db2025-12-30.b',
      'db2025-12-30.a',
    ]);
    expect(summarizeYears(shows)).toEqual([
      { year: 2006, showCount: 1 },
      { year: 2025, showCount: 1 },
    ]);
  });

  it('tolerates an empty or malformed response', () => {
    expect(parseRecordings({})).toEqual([]);
    expect(parseRecordings(null)).toEqual([]);
  });
});

describe('parseTracks', () => {
  it('keeps one streamable file per track, prefers MP3, sorts by track number', () => {
    const files = [
      { name: 'bp-d1t10.flac', format: 'Flac', title: 'Ten' },
      {
        name: 'bp-d1t10.mp3',
        format: 'VBR MP3',
        title: 'Ten',
        track: '10',
        length: '02:00',
        original: 'bp-d1t10.flac',
      },
      { name: 'bp-d1t2.ogg', format: 'Ogg Vorbis', length: '61.5', original: 'bp-d1t2.shn' },
      {
        name: 'bp-d1t2.mp3',
        format: 'VBR MP3',
        title: 'Lunar Cycle >',
        track: '2',
        original: 'bp-d1t2.shn',
      },
      {
        name: 'bp-d1t1.mp3',
        format: 'VBR MP3',
        title: 'Intro',
        track: '01/12',
        original: 'bp-d1t1.shn',
      },
      { name: 'cover.png', format: 'PNG' },
    ];
    const tracks = parseTracks('bp2003-04-04', files);
    expect(tracks.map((t) => t.title)).toEqual(['Intro', 'Lunar Cycle', 'Ten']);
    expect(tracks.map((t) => t.fileName)).toEqual(['bp-d1t1.mp3', 'bp-d1t2.mp3', 'bp-d1t10.mp3']);
    expect(tracks[1]!.segue).toBe(true);
    expect(tracks[0]!.segue).toBe(false);
    expect(tracks[2]!.duration).toBe(120);
    expect(tracks[0]!.url).toBe('https://archive.org/download/bp2003-04-04/bp-d1t1.mp3');
  });

  it('borrows the title from a sibling copy and falls back to the file name', () => {
    const files = [
      { name: 'a.ogg', format: 'Ogg Vorbis', original: 'a.flac' },
      { name: 'a.flac', format: 'Flac', title: 'Shimmy', track: '1' },
      { name: 'b.ogg', format: 'Ogg Vorbis' },
    ];
    // flac is not streamable, so only the ogg copies survive
    const tracks = parseTracks('x', files);
    expect(tracks.map((t) => t.title)).toEqual(['a', 'b']);
  });

  it('sorts by file name with numeric order when track numbers are missing', () => {
    const files = ['t10.mp3', 't2.mp3', 't1.mp3'].map((name) => ({ name, format: 'VBR MP3' }));
    expect(parseTracks('x', files).map((t) => t.fileName)).toEqual(['t1.mp3', 't2.mp3', 't10.mp3']);
  });

  it('URL-encodes identifiers and file names', () => {
    const [track] = parseTracks('id with space', [
      { name: 'Set 1/01 Song #1.mp3', format: 'VBR MP3' },
    ]);
    expect(track!.url).toBe(
      'https://archive.org/download/id%20with%20space/Set%201/01%20Song%20%231.mp3',
    );
  });
});

describe('parseShowDetails', () => {
  it('throws NotFoundError for the empty object archive.org returns for unknown items', () => {
    expect(() => parseShowDetails('nope', {})).toThrow(NotFoundError);
  });

  it('reads metadata', () => {
    const details = parseShowDetails('db2025-12-30.x', {
      metadata: {
        title: 'T',
        date: '2025-12-30',
        venue: 'Royale, Boston, MA',
        coverage: 'Boston, MA',
        taper: 'Pat',
      },
      files: [],
    });
    expect(details).toMatchObject({
      date: '2025-12-30',
      venue: 'Royale',
      location: 'Boston, MA',
      taper: 'Pat',
      tracks: [],
    });
  });
});
