import { useQuery } from '@tanstack/react-query';
import type { Band } from '../config/bands';
import { fetchCollection, fetchShow, NotFoundError } from './archive';

const HOUR = 60 * 60 * 1000;

export function useCollection(band: Band) {
  return useQuery({
    queryKey: ['collection', band.collection],
    queryFn: ({ signal }) => fetchCollection(band.collection, signal),
    staleTime: 6 * HOUR,
  });
}

export function useShow(identifier: string) {
  return useQuery({
    queryKey: ['show', identifier],
    queryFn: ({ signal }) => fetchShow(identifier, signal),
    staleTime: 24 * HOUR,
    retry: (count, error) => !(error instanceof NotFoundError) && count < 2,
  });
}
