// Trazas sintéticas con solución conocida. Solo se usan en pruebas.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toCsv, toGpx, toKml } from './export.ts';
import { fmtDuration, fmtLap } from './format.ts';
import { addMonths, completeReminder, odometerM, reminderStatus } from './garage.ts';
import { crossingFraction, distanceM, offset } from './geo.ts';
import { bestLap, deltaByDistance, detectLaps, idealLapMs, lineAt } from './laps.ts';
import { applyZones, trim } from './privacy.ts';
import { analyze, buildSeries } from './telemetry.ts';
import type { Motorcycle, Reminder, Ride, Sample } from './types.ts';

const origin = { lat: 4.65, lon: -74.1 };
const T0 = 1_700_000_000_000;

const sample = (p: { lat: number; lon: number }, s: number, extra: Partial<Sample> = {}): Sample => ({
  ...p,
  t: T0 + s * 1000,
  alt: 2600,
  acc: 5,
  speed: null,
  heading: null,
  mock: false,
  segment: 0,
  ...extra,
});

/** Recta hacia el este a velocidad constante. */
const straight = (n: number, v: number, extra: Partial<Sample> = {}) =>
  Array.from({ length: n }, (_, i) => sample(offset(origin, 90, v * i), i, { speed: v, ...extra }));

/** Círculo a velocidad constante. `dir` 1 = horario (curva a derechas). */
const circle = (n: number, v: number, radius: number, dir: 1 | -1 = 1) =>
  Array.from({ length: n }, (_, i) => {
    const angle = (dir * (v * i) * 180) / (radius * Math.PI);
    return sample(offset(origin, angle, radius), i, { speed: v });
  });

const times = (samples: Sample[]) => ({
  startedAt: samples[0].t,
  endedAt: samples[samples.length - 1].t,
  pausedMs: 0,
});

const near = (actual: number | null, expected: number, tolerance: number) => {
  assert.ok(actual !== null && Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected} ± ${tolerance}`);
};

test('distancia y desplazamiento son coherentes', () => {
  near(distanceM(origin, offset(origin, 45, 1000)), 1000, 0.5);
});

test('recta: distancia, duración y velocidades', () => {
  const s = straight(101, 20);
  const { summary } = analyze(s, times(s));
  near(summary.distanceM, 2000, 2);
  assert.equal(summary.durationS, 100);
  near(summary.movingS, 100, 0.1);
  near(summary.avgSpeedMps, 20, 0.05);
  near(summary.maxSpeedMps, 20, 0.001);
  assert.equal(summary.quality, 'GOOD');
});

test('sin velocidad Doppler se deriva de las posiciones', () => {
  const s = straight(60, 15).map((x) => ({ ...x, speed: null }));
  near(analyze(s, times(s)).summary.maxSpeedMps, 15, 0.2);
});

test('un pico aislado no se convierte en velocidad máxima', () => {
  const s = straight(60, 10);
  s[30] = { ...s[30], speed: 80 };
  near(analyze(s, times(s)).summary.maxSpeedMps, 10, 0.001);
});

test('un salto imposible de posición se descarta', () => {
  const s = straight(60, 10);
  s[30] = { ...s[30], ...offset(origin, 0, 5000) };
  const { points, summary } = analyze(s, times(s));
  assert.equal(points.length, 59);
  near(summary.distanceM, 590, 2);
});

test('las posiciones imprecisas bajan la calidad', () => {
  const s = straight(100, 10).map((x, i) => (i % 3 === 0 ? { ...x, acc: 80 } : x));
  assert.equal(analyze(s, times(s)).summary.quality, 'POOR');
});

test('una ubicación simulada invalida la sesión', () => {
  const s = straight(20, 10);
  s[5] = { ...s[5], mock: true };
  assert.equal(analyze(s, times(s)).summary.quality, 'INVALID');
});

test('parado no acumula distancia por la deriva del GPS', () => {
  const s = Array.from({ length: 60 }, (_, i) => sample(offset(origin, (i * 97) % 360, 1.5), i, { speed: 0 }));
  assert.equal(analyze(s, times(s)).summary.distanceM, 0);
});

test('al arrancar y frenar, la velocidad media no supera la máxima', () => {
  // Intervalos con un extremo parado: cuentan igual para la distancia y para el tiempo.
  const speeds = [0, 0, 10, 10, 10, 0, 0, 10, 10, 0];
  let d = 0;
  const s = speeds.map((v, i) => sample(offset(origin, 90, (d += 10)), i, { speed: v }));
  const { summary } = analyze(s, times(s));
  assert.ok(summary.avgSpeedMps! <= summary.maxSpeedMps! + 0.01, `${summary.avgSpeedMps} > ${summary.maxSpeedMps}`);
  near(summary.avgSpeedMps, summary.distanceM / summary.movingS, 0.1);
});

test('no se suma distancia a través de una pausa ni de un hueco largo', () => {
  const a = straight(11, 10);
  const jumped = (segment: number, at: number) =>
    straight(11, 10).map((x, i) => ({ ...x, ...offset(origin, 90, 1000 + 10 * i), t: T0 + (at + i) * 1000, segment }));
  for (const s of [[...a, ...jumped(1, 200)], [...a, ...jumped(0, 200)]]) {
    near(analyze(s, times(s)).summary.distanceM, 200, 1);
  }
});

for (const [dir, side] of [[1, 'derecha'], [-1, 'izquierda']] as const) {
  test(`inclinación estimada en un círculo a ${side}`, () => {
    const v = 20;
    const radius = 100;
    const expected = (Math.atan((v * v) / (radius * 9.80665)) * 180) / Math.PI;
    const s = circle(60, v, radius, dir);
    const { summary } = analyze(s, times(s));
    near(dir === 1 ? summary.maxLeanRightDeg : summary.maxLeanLeftDeg, expected, 0.5);
    assert.equal(dir === 1 ? summary.maxLeanLeftDeg : summary.maxLeanRightDeg, null);
  });
}

test('a baja velocidad no hay dato de inclinación (no es cero)', () => {
  const s = circle(30, 3, 20);
  assert.ok(buildSeries(s, T0).every((p) => p.lean === null));
});

test('aceleración y frenada estimadas', () => {
  const speeds = [...Array(10)].map((_, i) => 2 * i).concat([...Array(10)].map((_, i) => 18 - 1.5 * i));
  let d = 0;
  const s = speeds.map((v, i) => sample(offset(origin, 90, (d += v)), i, { speed: v }));
  const { summary } = analyze(s, times(s));
  near(summary.maxAccelMps2, 2, 0.01);
  near(summary.maxBrakeMps2, 1.5, 0.01);
});

test('el desnivel ignora el ruido pequeño', () => {
  const s = straight(50, 10).map((x, i) => ({ ...x, alt: 100 + (i % 2) }));
  assert.equal(analyze(s, times(s)).summary.ascentM, 0);
  const climb = straight(51, 10).map((x, i) => ({ ...x, alt: 100 + i }));
  near(analyze(climb, times(climb)).summary.ascentM, 48, 3);
});

test('cruce de línea: sentido y fracción', () => {
  const a = offset(origin, 0, 10);
  const b = offset(origin, 180, 10);
  near(crossingFraction(offset(origin, 270, 5), offset(origin, 90, 15), a, b), 0.25, 0.001);
  assert.equal(crossingFraction(offset(origin, 90, 5), offset(origin, 90, 15), a, b), null);
});

test('vueltas en un circuito circular, con parciales', () => {
  const v = 20;
  const radius = 100;
  const lapS = (2 * Math.PI * radius) / v;
  const points = buildSeries(circle(200, v, radius), T0);
  const finish = lineAt(points, 5)!;
  const sector = lineAt(points, 18)!;
  const laps = detectLaps(points, finish, [sector]);
  assert.equal(laps.length, 6);
  for (const lap of laps) {
    near(lap.durationMs / 1000, lapS, 0.1);
    assert.equal(lap.sectorMs.length, 2);
    near((lap.sectorMs[0] + lap.sectorMs[1]) / 1000, lap.durationMs / 1000, 0.002);
    assert.ok(lap.valid && lap.uncertaintyMs >= 100);
  }
  assert.ok(idealLapMs(laps)! <= bestLap(laps)!.durationMs);
});

test('cruzar en sentido contrario no cuenta', () => {
  const forward = buildSeries(circle(100, 20, 100, 1), T0);
  const backward = buildSeries(circle(100, 20, 100, -1), T0);
  assert.equal(detectLaps(backward, lineAt(forward, 5)!).length, 0);
});

test('una vuelta con pausa se marca como no válida', () => {
  const s = circle(100, 20, 100).map((x, i) => ({ ...x, segment: i < 50 ? 0 : 1 }));
  const points = buildSeries(s, T0);
  const laps = detectLaps(points, lineAt(points, 5)!);
  assert.ok(laps.some((l) => !l.valid && l.invalidReason === 'Incluye una pausa'));
});

test('diferencia por distancia entre dos sesiones', () => {
  const fast = buildSeries(straight(101, 20), T0);
  const slow = buildSeries(straight(101, 10), T0);
  const delta = deltaByDistance(fast, slow);
  near(delta[delta.length - 1].delta, 50, 0.5);
});

test('las zonas de privacidad quitan puntos y parten el trazado', () => {
  const s = straight(101, 10);
  const middle = { id: 'z', name: 'casa', ...offset(origin, 90, 500), radiusM: 100 };
  const out = applyZones(s, [middle]);
  assert.ok(out.every((p) => distanceM(p, middle) > 100));
  assert.deepEqual([...new Set(out.map((p) => p.segment))], [0, 1]);
  assert.equal(toGpx('x', out).match(/<trkseg>/g)?.length, 2);
});

test('recorte sin modificar el original', () => {
  const s = straight(61, 10);
  assert.equal(trim(s, 10, 20).length, 31);
  assert.equal(s.length, 61);
});

test('exportaciones: escapan texto y dejan vacío lo que no existe', () => {
  const s = straight(3, 10).map((x) => ({ ...x, alt: null }));
  assert.ok(toGpx('<a & "b">', s).includes('&lt;a &amp; &quot;b&quot;&gt;'));
  assert.ok(!toGpx('x', s).includes('<ele>'));
  assert.ok(!toKml('</name><x>', s).includes('<x>'));
  const row = toCsv(buildSeries(s, T0)).split('\r\n')[1].split(',');
  assert.equal(row.length, 9);
  assert.equal(row[6], '');
});

test('odómetro, recordatorios y repetición', () => {
  const bike: Motorcycle = {
    id: 'm', brand: 'B', model: 'M', year: 2020, nickname: '', displacementCc: null, initialOdometerM: 1000, notes: '',
  };
  const ride = (startedAt: string) =>
    ({ motorcycleId: 'm', startedAt: Date.parse(startedAt), summary: { distanceM: 500 } }) as Ride;
  assert.equal(odometerM(bike, [ride('2026-01-01T10:00:00')], []), 1500);
  const service = { id: 's', motorcycleId: 'm', date: '2026-02-01', type: 'Aceite', odometerM: 9000, cost: null, parts: '', notes: '' };
  assert.equal(odometerM(bike, [ride('2026-01-01T10:00:00'), ride('2026-03-01T10:00:00')], [service]), 9500);

  const r: Reminder = {
    id: 'r', motorcycleId: 'm', title: 'Aceite', dueDate: '2026-03-01', dueOdometerM: 5_000_000,
    repeatMonths: 6, repeatM: 5_000_000, done: false,
  };
  assert.equal(reminderStatus(r, '2026-01-01', 0), 'OK');
  assert.equal(reminderStatus(r, '2026-02-20', 0), 'SOON');
  assert.equal(reminderStatus(r, '2026-03-02', 0), 'OVERDUE');
  assert.equal(reminderStatus(r, '2026-01-01', 5_000_000), 'OVERDUE');
  const next = completeReminder(r, '2026-03-01', 4_800_000);
  assert.equal(next.dueDate, '2026-09-01');
  assert.equal(next.dueOdometerM, 9_800_000);
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
});

test('formatos', () => {
  assert.equal(fmtDuration(3671), '1:01:11');
  assert.equal(fmtLap(59_960), '1:00.0');
  assert.equal(fmtLap(83_449), '1:23.4');
});
