import { describe, expect, it } from 'vitest';
import { formatShowDate, formatTime } from './format';

describe('formatTime', () => {
  it.each([
    [0, '0:00'],
    [65.9, '1:05'],
    [3725, '1:02:05'],
    [undefined, '--:--'],
    [Number.NaN, '--:--'],
  ])('%s → %s', (input, expected) => expect(formatTime(input)).toBe(expected));
});

describe('formatShowDate', () => {
  it('does not shift the day across time zones', () => {
    expect(formatShowDate('2005-07-04')).toBe('Mon, Jul 4, 2005');
    expect(formatShowDate('2005-07-04', 'short')).toBe('Jul 4');
  });
  it('passes through things that are not dates', () => {
    expect(formatShowDate('unknown')).toBe('unknown');
  });
});
