export type Units = 'METRIC' | 'IMPERIAL';

const NONE = '—';

export const speedUnit = (u: Units) => (u === 'METRIC' ? 'km/h' : 'mph');
export const distanceUnit = (u: Units) => (u === 'METRIC' ? 'km' : 'mi');
export const speedValue = (mps: number, u: Units) => mps * (u === 'METRIC' ? 3.6 : 2.2369362921);
export const distanceValue = (m: number, u: Units) => m / (u === 'METRIC' ? 1000 : 1609.344);
export const toMeters = (value: number, u: Units) => value * (u === 'METRIC' ? 1000 : 1609.344);

export const fmtSpeed = (mps: number | null, u: Units) =>
  mps === null ? NONE : `${Math.round(speedValue(mps, u))} ${speedUnit(u)}`;

export const fmtDistance = (m: number | null, u: Units, digits = 1) =>
  m === null ? NONE : `${distanceValue(m, u).toFixed(digits)} ${distanceUnit(u)}`;

export const fmtAngle = (deg: number | null) => (deg === null ? NONE : `${Math.round(deg)}°`);

export const fmtAccel = (v: number | null) => (v === null ? NONE : `${(v / 9.80665).toFixed(2)} g`);

export function fmtDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Tiempo de vuelta con décimas: el GPS del teléfono no permite centésimas. */
export function fmtLap(ms: number): string {
  const tenths = Math.round(ms / 100);
  const m = Math.floor(tenths / 600);
  const s = ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

export function fmtDate(ms: number): string {
  return new Date(ms).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

/** Fecha local de hoy, AAAA-MM-DD. */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
