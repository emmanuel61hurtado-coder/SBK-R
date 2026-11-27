import type { Coordinate } from './types.ts';

const EARTH_RADIUS_M = 6_371_008.8;
const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function distanceM(a: Coordinate, b: Coordinate): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rumbo de `a` a `b` en grados [0, 360). */
export function bearingDeg(a: Coordinate, b: Coordinate): number {
  const dLon = rad(b.lon - a.lon);
  const y = Math.sin(dLon) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(dLon);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/** Diferencia angular con signo en (-180, 180]. Positiva en sentido horario. */
export function angleDiffDeg(from: number, to: number): number {
  const d = ((to - from + 540) % 360) - 180;
  return d === -180 ? 180 : d;
}

/** Punto a `meters` de `origin` con el rumbo dado (válido para distancias cortas). */
export function offset(origin: Coordinate, headingDeg: number, meters: number): Coordinate {
  const dLat = (meters * Math.cos(rad(headingDeg))) / EARTH_RADIUS_M;
  const dLon = (meters * Math.sin(rad(headingDeg))) / (EARTH_RADIUS_M * Math.cos(rad(origin.lat)));
  return { lat: origin.lat + deg(dLat), lon: origin.lon + deg(dLon) };
}

/**
 * Fracción del tramo p1→p2 en la que cruza el segmento a-b, o `null` si no lo cruza.
 * Usa una proyección plana local, suficiente a escala de una línea de meta.
 */
export function crossingFraction(p1: Coordinate, p2: Coordinate, a: Coordinate, b: Coordinate): number | null {
  const k = Math.cos(rad(a.lat));
  const xy = (p: Coordinate) => [(p.lon - a.lon) * k, p.lat - a.lat] as const;
  const [x1, y1] = xy(p1);
  const [x2, y2] = xy(p2);
  const [bx, by] = xy(b);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const den = dx * by - dy * bx;
  if (den === 0) return null;
  const u = (y1 * bx - x1 * by) / den;
  const v = (y1 * dx - x1 * dy) / den;
  // Intervalo semiabierto: un cruce justo sobre una muestra se cuenta una sola vez.
  return u > 0 && u <= 1 && v >= 0 && v <= 1 ? u : null;
}
