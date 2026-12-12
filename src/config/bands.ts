export interface Band {
  /** URL segment, e.g. /brothers-past */
  slug: string;
  name: string;
  /** archive.org collection identifier */
  collection: string;
  tagline: string;
  /** Tailwind gradient classes used for the band's accent */
  accent: string;
}

export const bands: readonly Band[] = [
  {
    slug: 'brothers-past',
    name: 'Brothers Past',
    collection: 'BrothersPast',
    tagline: 'Livetronica from Philadelphia',
    accent: 'from-sky-500 to-indigo-600',
  },
  {
    slug: 'disco-biscuits',
    name: 'The Disco Biscuits',
    collection: 'DiscoBiscuits',
    tagline: 'Trance-fusion from Philadelphia',
    accent: 'from-fuchsia-500 to-orange-500',
  },
];

export function getBand(slug: string | undefined): Band | undefined {
  return bands.find((b) => b.slug === slug);
}
