import { distanceM } from './geo.ts';
import type { PrivacyZone, Sample } from './types.ts';

/**
 * Quita las posiciones dentro de las zonas. Cada tramo visible pasa a ser un segmento distinto,
 * para que ninguna exportación trace una línea a través de la zona oculta.
 */
export function applyZones(samples: Sample[], zones: PrivacyZone[]): Sample[] {
  const out: Sample[] = [];
  let segment = 0;
  let previous: number | null = null;
  let hidden = false;
  for (const s of samples) {
    if (zones.some((z) => distanceM(z, s) <= z.radiusM)) {
      hidden = true;
      continue;
    }
    if (previous !== null && (hidden || s.segment !== previous)) segment++;
    previous = s.segment;
    hidden = false;
    out.push({ ...s, segment });
  }
  return out;
}

/** Recorta segundos del principio y del final sin modificar el original. */
export function trim(samples: Sample[], startS: number, endS: number): Sample[] {
  if (!samples.length) return [];
  const from = samples[0].t + startS * 1000;
  const to = samples[samples.length - 1].t - endS * 1000;
  return samples.filter((s) => s.t >= from && s.t <= to);
}
