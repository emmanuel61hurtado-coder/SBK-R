import { angleDiffDeg, bearingDeg, crossingFraction, offset } from './geo.ts';
import type { Lap, Line, Point } from './types.ts';

const MAX_GAP_S = 10;

/** Línea perpendicular a la marcha en el punto indicado. `null` si no hay rumbo determinable. */
export function lineAt(points: Point[], index: number, halfWidthM = 15): Line | null {
  const here = points[index];
  if (!here) return null;
  const before = points[index - 1]?.segment === here.segment ? points[index - 1] : here;
  const after = points[index + 1]?.segment === here.segment ? points[index + 1] : here;
  if (before.lat === after.lat && before.lon === after.lon) return null;
  const headingDeg = bearingDeg(before, after);
  return {
    a: offset(here, headingDeg - 90, halfWidthM),
    b: offset(here, headingDeg + 90, halfWidthM),
    headingDeg,
  };
}

type Crossing = { t: number; index: number; uncertaintyS: number };

/** Cruces de la línea en el sentido definido, con el instante interpolado. */
export function crossings(points: Point[], line: Line): Crossing[] {
  const found: Crossing[] = [];
  for (let i = 1; i < points.length; i++) {
    const p1 = points[i - 1];
    const p2 = points[i];
    const dt = p2.t - p1.t;
    if (p1.segment !== p2.segment || dt > MAX_GAP_S) continue;
    const u = crossingFraction(p1, p2, line.a, line.b);
    if (u === null || Math.abs(angleDiffDeg(line.headingDeg, bearingDeg(p1, p2))) >= 90) continue;
    // Estimación conservadora: una cuarta parte del intervalo de muestreo.
    found.push({ t: p1.t + u * dt, index: i, uncertaintyS: dt / 4 });
  }
  return found;
}

export function detectLaps(points: Point[], finish: Line, sectors: Line[] = [], minLapS = 20): Lap[] {
  const marks: Crossing[] = [];
  for (const c of crossings(points, finish)) {
    if (!marks.length || c.t - marks[marks.length - 1].t >= minLapS) marks.push(c);
  }
  const sectorCrossings = sectors.map((s) => crossings(points, s));
  return marks.slice(1).map((end, i) => {
    const start = marks[i];
    const inside = points.slice(start.index, end.index);
    const paused = inside.some((p) => p.segment !== points[start.index].segment);
    const gap = inside.some((p, k) => k > 0 && p.t - inside[k - 1].t > MAX_GAP_S);
    // Los parciales solo se muestran si se cruzaron todas las líneas, en orden.
    const splits: number[] = [];
    let from = start.t;
    for (const list of sectorCrossings) {
      const hit = list.find((c) => c.t > from && c.t < end.t);
      if (!hit) break;
      splits.push(hit.t);
      from = hit.t;
    }
    const complete = sectors.length > 0 && splits.length === sectors.length;
    const edges = [start.t, ...splits, end.t];
    const speeds = inside.map((p) => p.speed).filter((v): v is number => v !== null);
    return {
      number: i + 1,
      startedOffsetMs: Math.round(start.t * 1000),
      durationMs: Math.round((end.t - start.t) * 1000),
      uncertaintyMs: Math.max(100, Math.round(Math.hypot(start.uncertaintyS, end.uncertaintyS) * 1000)),
      sectorMs: complete ? edges.slice(1).map((t, k) => Math.round((t - edges[k]) * 1000)) : [],
      maxSpeedMps: speeds.length ? Math.max(...speeds) : null,
      valid: !paused && !gap,
      invalidReason: paused ? 'Incluye una pausa' : gap ? 'Pérdida de señal' : null,
    };
  });
}

export function bestLap(laps: Lap[]): Lap | null {
  return laps.filter((l) => l.valid).sort((a, b) => a.durationMs - b.durationMs)[0] ?? null;
}

/** Suma de los mejores parciales de vueltas válidas. Es un tiempo teórico. */
export function idealLapMs(laps: Lap[]): number | null {
  const full = laps.filter((l) => l.valid && l.sectorMs.length > 0);
  if (!full.length) return null;
  return full[0].sectorMs.reduce((sum, _, k) => sum + Math.min(...full.map((l) => l.sectorMs[k])), 0);
}

/** Tiempo transcurrido al alcanzar `distance`, interpolado. */
function timeAt(points: Point[], distance: number): number | null {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (b.distance >= distance && b.distance > a.distance) {
      return a.t + ((distance - a.distance) / (b.distance - a.distance)) * (b.t - a.t);
    }
  }
  return null;
}

/** Diferencia de tiempo B − A por distancia recorrida. Positiva: B va más lento. */
export function deltaByDistance(a: Point[], b: Point[], steps = 100): { distance: number; delta: number }[] {
  if (a.length < 2 || b.length < 2) return [];
  const total = Math.min(a[a.length - 1].distance, b[b.length - 1].distance);
  if (total <= 0) return [];
  const out: { distance: number; delta: number }[] = [];
  for (let i = 1; i <= steps; i++) {
    const distance = (total * i) / steps;
    const ta = timeAt(a, distance);
    const tb = timeAt(b, distance);
    if (ta !== null && tb !== null) out.push({ distance, delta: tb - b[0].t - (ta - a[0].t) });
  }
  return out;
}
