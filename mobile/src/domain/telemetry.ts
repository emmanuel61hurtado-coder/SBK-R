import { angleDiffDeg, bearingDeg, distanceM } from './geo.ts';
import type { Point, Quality, Sample, Summary } from './types.ts';

export const ALGORITHM_VERSION = 'gps-2';

/** Umbrales iniciales. Pendientes de ajustar con pruebas de campo. */
export const LIMITS = {
  maxAccuracyM: 25,
  maxAccelMps2: 15,
  maxSpeedMps: 100,
  movingMps: 0.8,
  maxGapS: 10,
  leanMinSpeedMps: 5.6,
  leanMaxDeg: 55,
  leanMaxAccuracyM: 15,
  ascentHysteresisM: 3,
};

const G = 9.80665;
type Timed = Sample & { v: number | null };

/** Descarta muestras imprecisas, simuladas, desordenadas o con saltos imposibles. */
export function validSamples(samples: Sample[]): Sample[] {
  const out: Sample[] = [];
  for (const s of samples) {
    if (s.mock || s.acc === null || s.acc > LIMITS.maxAccuracyM) continue;
    const prev = out[out.length - 1];
    if (prev) {
      const dt = (s.t - prev.t) / 1000;
      if (dt <= 0) continue;
      const slack = (s.acc + (prev.acc ?? 0)) / dt;
      if (s.segment === prev.segment && distanceM(prev, s) / dt > LIMITS.maxSpeedMps + slack) continue;
    }
    out.push(s);
  }
  return out;
}

function withSpeed(samples: Sample[]): Timed[] {
  const out: Timed[] = [];
  let last: Timed | null = null;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    let v: number | null = s.speed !== null && s.speed >= 0 ? s.speed : null;
    if (v === null) {
      // Sin velocidad Doppler: se deriva sobre una ventana de ~3 s para reducir el ruido.
      let j = i - 1;
      while (j > 0 && s.t - samples[j].t < 3000 && samples[j - 1].segment === s.segment) j--;
      const from = samples[j];
      if (from && from.segment === s.segment) {
        const dt = (s.t - from.t) / 1000;
        const d = distanceM(from, s);
        if (dt > 0 && dt <= LIMITS.maxGapS) v = d < Math.max(s.acc ?? 0, from.acc ?? 0) / 2 ? 0 : d / dt;
      }
    }
    if (v !== null && v > LIMITS.maxSpeedMps) v = null;
    if (v !== null && last && last.v !== null && last.segment === s.segment) {
      const dt = (s.t - last.t) / 1000;
      if (Math.abs(v - last.v) / dt > LIMITS.maxAccelMps2) v = null;
    }
    const timed = { ...s, v };
    out.push(timed);
    if (v !== null) last = timed;
  }
  return out;
}

/** Un intervalo es de movimiento si lo es alguno de sus extremos. Vale para distancia y tiempo. */
const isMoving = (a: number | null, b: number | null) => (a ?? 0) > LIMITS.movingMps || (b ?? 0) > LIMITS.movingMps;

/** Mayor valor sostenido en dos muestras consecutivas del mismo segmento. */
function sustainedMax(points: Point[], value: (p: Point) => number | null): number | null {
  let best: number | null = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a.segment !== b.segment || b.t - a.t > LIMITS.maxGapS) continue;
    const x = value(a);
    const y = value(b);
    if (x === null || y === null) continue;
    const m = Math.min(x, y);
    if (best === null || m > best) best = m;
  }
  return best;
}

export function buildSeries(samples: Sample[], startedAt: number): Point[] {
  const timed = withSpeed(validSamples(samples));
  let distance = 0;
  return timed.map((s, i) => {
    const prev = timed[i - 1];
    const next = timed[i + 1];
    if (prev && prev.segment === s.segment) {
      const dt = (s.t - prev.t) / 1000;
      if (isMoving(prev.v, s.v) && dt <= LIMITS.maxGapS) distance += distanceM(prev, s);
    }
    const around =
      prev && next && prev.segment === s.segment && next.segment === s.segment && (next.t - prev.t) / 1000 <= 4;
    let accel: number | null = null;
    let lean: number | null = null;
    if (around && prev.v !== null && next.v !== null) {
      accel = (next.v - prev.v) / ((next.t - prev.t) / 1000);
    }
    const precise = [prev, s, next].every((p) => p && (p.acc ?? Infinity) <= LIMITS.leanMaxAccuracyM);
    if (around && precise && s.v !== null && s.v >= LIMITS.leanMinSpeedMps) {
      // Rumbo medido en la mitad de cada tramo; su cambio es la velocidad de giro de la trayectoria.
      const turn = angleDiffDeg(bearingDeg(prev, s), bearingDeg(s, next));
      const rate = (turn * Math.PI) / 180 / ((next.t - prev.t) / 2000);
      const angle = (Math.atan((s.v * rate) / G) * 180) / Math.PI;
      if (Math.abs(angle) <= LIMITS.leanMaxDeg) lean = angle;
    }
    return {
      lat: s.lat,
      lon: s.lon,
      t: (s.t - startedAt) / 1000,
      distance,
      speed: s.v,
      alt: s.alt,
      accel,
      lean,
      segment: s.segment,
    };
  });
}

function ascent(points: Point[]): number | null {
  let base: number | null = null;
  let total = 0;
  let segment = -1;
  for (const p of points) {
    if (p.alt === null) continue;
    if (base === null || p.segment !== segment) {
      base = p.alt;
      segment = p.segment;
    } else if (p.alt - base >= LIMITS.ascentHysteresisM) {
      total += p.alt - base;
      base = p.alt;
    } else if (base - p.alt >= LIMITS.ascentHysteresisM) {
      base = p.alt;
    }
  }
  return base === null ? null : total;
}

function quality(raw: Sample[], valid: Sample[]): { quality: Quality; qualityReasons: string[] } {
  if (raw.some((s) => s.mock)) {
    return { quality: 'INVALID', qualityReasons: ['Contiene ubicaciones simuladas'] };
  }
  if (valid.length < 2) return { quality: 'POOR', qualityReasons: ['No hay suficientes posiciones válidas'] };
  const ratio = valid.length / raw.length;
  const gaps = valid.filter(
    (s, i) => i > 0 && s.segment === valid[i - 1].segment && (s.t - valid[i - 1].t) / 1000 > LIMITS.maxGapS,
  ).length;
  const sorted = valid.map((s) => s.acc as number).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const reasons: string[] = [];
  if (ratio < 0.95) reasons.push(`${Math.round((1 - ratio) * 100)} % de las posiciones se descartaron`);
  if (gaps) reasons.push(`${gaps} ${gaps === 1 ? 'hueco' : 'huecos'} de señal de más de ${LIMITS.maxGapS} s`);
  if (median > 8) reasons.push(`Precisión mediana de ${Math.round(median)} m`);
  return { quality: reasons.length === 0 ? 'GOOD' : ratio >= 0.8 ? 'FAIR' : 'POOR', qualityReasons: reasons };
}

export function analyze(
  samples: Sample[],
  times: { startedAt: number; endedAt: number; pausedMs: number },
): { points: Point[]; summary: Summary } {
  const points = buildSeries(samples, times.startedAt);
  let movingS = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dt = b.t - a.t;
    if (a.segment === b.segment && dt <= LIMITS.maxGapS && isMoving(a.speed, b.speed)) movingS += dt;
  }
  const distance = points.length ? points[points.length - 1].distance : 0;
  const positive = (v: number | null) => (v !== null && v > 0 ? v : null);
  const summary: Summary = {
    durationS: Math.max(0, Math.round((times.endedAt - times.startedAt - times.pausedMs) / 1000)),
    movingS: Math.round(movingS),
    distanceM: distance,
    avgSpeedMps: movingS > 0 ? distance / movingS : null,
    maxSpeedMps: sustainedMax(points, (p) => p.speed),
    maxLeanLeftDeg: positive(sustainedMax(points, (p) => (p.lean === null ? null : -p.lean))),
    maxLeanRightDeg: positive(sustainedMax(points, (p) => p.lean)),
    maxAccelMps2: positive(sustainedMax(points, (p) => p.accel)),
    maxBrakeMps2: positive(sustainedMax(points, (p) => (p.accel === null ? null : -p.accel))),
    ascentM: ascent(points),
    ...quality(samples, validSamples(samples)),
    algorithmVersion: ALGORITHM_VERSION,
  };
  return { points, summary };
}
