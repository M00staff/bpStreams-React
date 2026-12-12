/** 734 → "12:14", 3725 → "1:02:05" */
export function formatTime(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return '--:--';
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** "2005-07-04" → "Mon, Jul 4, 2005" (parsed as a calendar date, not UTC midnight) */
export function formatShowDate(iso: string, style: 'long' | 'short' = 'long'): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: style === 'long' ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    year: style === 'long' ? 'numeric' : undefined,
  });
}
