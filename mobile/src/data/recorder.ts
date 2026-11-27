// Máquina de estados de la grabación. El estado se guarda en cada cambio para poder recuperarlo.
import { useSyncExternalStore } from 'react';

import { analyze } from '../domain/telemetry';
import type { Ride, RideMode, Sample } from '../domain/types';
import { newId } from './id';
import { location } from './location';
import type { Fix } from './location.types';
import { appendSamples, deleteSamples, readSamples } from './samples';
import { storage } from './storage';
import { update } from './store';

export type Active = {
  rideId: string;
  mode: RideMode;
  motorcycleId: string | null;
  circuitId: string | null;
  status: 'RECORDING' | 'PAUSED' | 'INTERRUPTED';
  startedAt: number;
  pausedAt: number | null;
  pausedMs: number;
  segment: number;
  count: number;
  distanceM: number;
  last: Sample | null;
  speedMps: number | null;
};

export type RecorderState = { ready: boolean; active: Active | null; error: string | null };

const KEY = 'active';
let state: RecorderState = { ready: false, active: null, error: null };
const listeners = new Set<() => void>();
const set = (next: Partial<RecorderState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

// Todas las operaciones se ejecutan en orden, para que no se pisen escrituras.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task);
  queue = next.catch(() => {});
  return next;
}

async function save(active: Active | null): Promise<void> {
  if (active) await storage.set(KEY, JSON.stringify(active));
  else await storage.remove(KEY);
  set({ active });
}

async function stored(): Promise<Active | null> {
  if (state.active) return state.active;
  const raw = await storage.get(KEY);
  return raw ? (JSON.parse(raw) as Active) : null;
}

async function ingest(fixes: Fix[]): Promise<void> {
  await serial(async () => {
    const active = await stored();
    if (!active || active.status !== 'RECORDING') return;
    const added: Sample[] = [];
    let { last, distanceM, speedMps } = active;
    for (const fix of fixes) {
      if (fix.t < active.startedAt || (last && fix.t <= last.t)) continue;
      const sample = { ...fix, segment: active.segment };
      added.push(sample);
      // Cifras en directo: mismas reglas que el cálculo final, sobre el último par de posiciones.
      const pair = analyze(last ? [last, sample] : [sample], { startedAt: active.startedAt, endedAt: sample.t, pausedMs: 0 });
      const point = pair.points[pair.points.length - 1];
      if (point && point.t * 1000 + active.startedAt === sample.t) {
        distanceM += pair.summary.distanceM;
        speedMps = point.speed;
      }
      last = sample;
    }
    if (!added.length) return;
    await appendSamples(active.rideId, active.count, added);
    await save({ ...active, last, distanceM, speedMps, count: active.count + added.length });
    set({ error: null });
  }).catch((e) => set({ error: `No se pudo guardar la posición: ${e instanceof Error ? e.message : e}` }));
}

location.setSink(ingest, (message) => set({ error: message }));

/** Al abrir la app: detecta una sesión que quedó a medias. */
export function restore(): Promise<void> {
  return serial(async () => {
    if (state.ready) return;
    let active = await stored();
    if (active && active.status !== 'INTERRUPTED') {
      const running = await location.isRunning().catch(() => false);
      if (!running && active.status === 'RECORDING') {
        active = { ...active, status: 'INTERRUPTED', speedMps: null };
        await storage.set(KEY, JSON.stringify(active));
      }
    }
    set({ ready: true, active });
  }).catch((e) => set({ ready: true, error: String(e) }));
}

export function start(options: { mode: RideMode; motorcycleId: string | null; circuitId: string | null }): Promise<void> {
  return serial(async () => {
    if (await stored()) throw new Error('Ya hay una grabación abierta.');
    const active: Active = {
      ...options,
      rideId: newId(),
      status: 'RECORDING',
      startedAt: Date.now(),
      pausedAt: null,
      pausedMs: 0,
      segment: 0,
      count: 0,
      distanceM: 0,
      last: null,
      speedMps: null,
    };
    await save(active);
    set({ error: null });
    try {
      await location.start();
    } catch (e) {
      await save(null);
      throw e;
    }
  });
}

export function pause(): Promise<void> {
  return serial(async () => {
    const active = await stored();
    if (!active || active.status !== 'RECORDING') return;
    await location.stop();
    await save({ ...active, status: 'PAUSED', pausedAt: Date.now(), speedMps: null });
  });
}

/** Reanuda tras una pausa o una interrupción; el tiempo intermedio no cuenta. */
export function resume(): Promise<void> {
  return serial(async () => {
    const active = await stored();
    if (!active || active.status === 'RECORDING') return;
    const since = active.pausedAt ?? active.last?.t ?? active.startedAt;
    await location.start();
    await save({
      ...active,
      status: 'RECORDING',
      pausedAt: null,
      pausedMs: active.pausedMs + Math.max(0, Date.now() - since),
      segment: active.segment + 1,
      last: null,
    });
    set({ error: null });
  });
}

/** Cierra la sesión y devuelve el recorrido guardado, o `null` si no había posiciones. */
export function finish(): Promise<Ride | null> {
  return serial(async () => {
    const active = await stored();
    if (!active) return null;
    await location.stop();
    const samples = await readSamples(active.rideId);
    if (samples.length < 2) {
      await deleteSamples(active.rideId);
      await save(null);
      return null;
    }
    // Si estaba interrumpida o en pausa, termina donde terminaron los datos o la pausa.
    const lastT = samples[samples.length - 1].t;
    const interrupted = active.status === 'INTERRUPTED';
    const endedAt = interrupted ? (active.pausedAt ?? lastT) : Date.now();
    const pausedMs = active.pausedMs + (active.pausedAt !== null && !interrupted ? endedAt - active.pausedAt : 0);
    const { summary } = analyze(samples, { startedAt: active.startedAt, endedAt, pausedMs });
    const ride: Ride = {
      id: active.rideId,
      mode: active.mode,
      title: active.mode === 'TRACK' ? 'Sesión en circuito' : 'Recorrido',
      notes: '',
      favorite: false,
      motorcycleId: active.motorcycleId,
      circuitId: active.circuitId,
      startedAt: active.startedAt,
      endedAt,
      pausedMs,
      summary,
    };
    await update((d) => ({ ...d, rides: [ride, ...d.rides.filter((r) => r.id !== ride.id)] }));
    await save(null);
    return ride;
  });
}

/** Descarta la sesión abierta y sus datos (al borrar todo). */
export function discard(): Promise<void> {
  return serial(async () => {
    const active = await stored();
    await location.stop();
    if (active) await deleteSamples(active.rideId);
    await save(null);
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useRecorder = () => useSyncExternalStore(subscribe, () => state, () => state);
