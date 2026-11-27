import { useEffect, useMemo, useState } from 'react';

import { analyze } from '../domain/telemetry';
import type { Point, Ride, Sample } from '../domain/types';
import { readSamples } from './samples';

export type RideData =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; samples: Sample[]; points: Point[] };

/** Posiciones de un recorrido y sus series calculadas. */
export function useRideData(ride: Ride | undefined): RideData {
  const [loaded, setLoaded] = useState<{ id: string; samples?: Sample[]; message?: string } | null>(null);
  const id = ride?.id;
  useEffect(() => {
    if (!id) return;
    let current = true;
    readSamples(id)
      .then((samples) => current && setLoaded({ id, samples }))
      .catch((e) => current && setLoaded({ id, message: String(e) }));
    return () => {
      current = false;
    };
  }, [id]);

  return useMemo<RideData>(() => {
    if (!ride || loaded?.id !== ride.id) return { status: 'loading' };
    if (!loaded.samples) return { status: 'error', message: loaded.message ?? 'Error de lectura' };
    return { status: 'ready', samples: loaded.samples, points: analyze(loaded.samples, ride).points };
  }, [ride, loaded]);
}
