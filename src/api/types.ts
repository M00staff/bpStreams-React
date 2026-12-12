/** One archive.org item: a single recording (tape/source) of a show. */
export interface Recording {
  identifier: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  year: number;
  title: string;
  venue?: string;
  location?: string;
  source?: string;
  downloads: number;
  avgRating?: number;
  numReviews: number;
}

/** All recordings of a band on one date. */
export interface Show {
  date: string;
  year: number;
  venue?: string;
  location?: string;
  /** Most-downloaded recording first. */
  recordings: Recording[];
}

export interface YearSummary {
  year: number;
  showCount: number;
}

export interface Track {
  title: string;
  /** True when the setlist marks a segue (">" or "->") into the next song. */
  segue: boolean;
  trackNumber?: number;
  fileName: string;
  url: string;
  /** Seconds, when archive.org provides it. */
  duration?: number;
}

export interface ShowDetails {
  identifier: string;
  title: string;
  date: string;
  venue?: string;
  location?: string;
  source?: string;
  taper?: string;
  lineage?: string;
  tracks: Track[];
}
