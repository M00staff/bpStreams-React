import { beforeEach, describe, expect, it } from 'vitest';
import type { Track } from '../api/types';
import { usePlayer } from './player';

const track = (n: number): Track => ({
  title: `T${n}`,
  segue: false,
  fileName: `${n}.mp3`,
  url: `u${n}`,
});
const show = { bandSlug: 'b', bandName: 'B', identifier: 'id', date: '2000-01-01' };

describe('player store', () => {
  beforeEach(() => usePlayer.setState({ queue: [], index: 0, isPlaying: false, show: undefined }));

  it('advances through the queue and stops at the end', () => {
    usePlayer.getState().playShow(show, [track(1), track(2)], 0);
    usePlayer.getState().next();
    expect(usePlayer.getState()).toMatchObject({ index: 1, isPlaying: true });
    usePlayer.getState().next();
    expect(usePlayer.getState()).toMatchObject({ index: 1, isPlaying: false });
  });

  it('does not go before the first track', () => {
    usePlayer.getState().playShow(show, [track(1), track(2)], 0);
    usePlayer.getState().previous();
    expect(usePlayer.getState().index).toBe(0);
  });

  it('toggle does nothing with an empty queue', () => {
    usePlayer.getState().toggle();
    expect(usePlayer.getState().isPlaying).toBe(false);
  });
});
