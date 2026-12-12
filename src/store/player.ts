import { create } from 'zustand';
import type { Track } from '../api/types';

export interface NowPlayingShow {
  bandSlug: string;
  bandName: string;
  identifier: string;
  date: string;
  venue?: string;
}

interface PlayerState {
  show?: NowPlayingShow;
  queue: Track[];
  index: number;
  isPlaying: boolean;
  /** Start playing a show's tracks at the given position. */
  playShow: (show: NowPlayingShow, tracks: Track[], index?: number) => void;
  setPlaying: (playing: boolean) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
}

export const usePlayer = create<PlayerState>()((set, get) => ({
  queue: [],
  index: 0,
  isPlaying: false,
  playShow: (show, tracks, index = 0) => set({ show, queue: tracks, index, isPlaying: true }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  toggle: () => set((s) => ({ isPlaying: s.queue.length > 0 && !s.isPlaying })),
  next: () => {
    const { index, queue } = get();
    // At the end of the show, stop instead of looping back to the start.
    if (index + 1 < queue.length) set({ index: index + 1, isPlaying: true });
    else set({ isPlaying: false });
  },
  previous: () => set((s) => ({ index: Math.max(0, s.index - 1), isPlaying: true })),
}));

export function useCurrentTrack(): Track | undefined {
  return usePlayer((s) => s.queue[s.index]);
}
