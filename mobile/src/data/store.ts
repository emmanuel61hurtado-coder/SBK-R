// Datos de la app (todo menos las posiciones). Funciona sin red y sin cuenta.
import { useSyncExternalStore } from 'react';

import type { Units } from '../domain/format';
import type { Circuit, Maintenance, Motorcycle, PrivacyZone, Reminder, Ride, Tire } from '../domain/types';
import { deleteSamples } from './samples';
import { storage } from './storage';

export type Settings = {
  units: Units;
  countdownS: number;
  hideDriving: boolean;
  showMapTiles: boolean;
  acceptedNotice: boolean;
};

export type Data = {
  schema: 1;
  rides: Ride[];
  motorcycles: Motorcycle[];
  maintenance: Maintenance[];
  tires: Tire[];
  reminders: Reminder[];
  circuits: Circuit[];
  zones: PrivacyZone[];
  settings: Settings;
};

export const emptyData = (): Data => ({
  schema: 1,
  rides: [],
  motorcycles: [],
  maintenance: [],
  tires: [],
  reminders: [],
  circuits: [],
  zones: [],
  settings: { units: 'METRIC', countdownS: 10, hideDriving: false, showMapTiles: true, acceptedNotice: false },
});

const KEY = 'data';
let data: Data | null = null;
let error: string | null = null;
let loading: Promise<void> | null = null;
let writing: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Lee los datos la primera vez; siempre resuelve con la versión vigente, no con la de la primera lectura. */
export function load(): Promise<Data> {
  loading ??= storage
    .get(KEY)
    .then((raw) => {
      const base = emptyData();
      const saved = raw ? (JSON.parse(raw) as Partial<Data>) : {};
      data = { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
      error = null;
      emit();
    })
    .catch((e) => {
      // No se sobrescribe nada: si la lectura falla, los datos guardados se conservan.
      loading = null;
      error = e instanceof Error ? e.message : String(e);
      emit();
      throw e;
    });
  return loading.then(() => data as Data);
}

export async function update(change: (d: Data) => Data): Promise<void> {
  await load();
  data = change(data as Data);
  emit();
  const snapshot = JSON.stringify(data);
  const write = writing.then(() => storage.set(KEY, snapshot));
  writing = write.catch(() => {});
  try {
    await write;
  } catch (e) {
    error = 'No se pudo guardar. Libera espacio y vuelve a intentarlo.';
    emit();
    throw e;
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useData = () => useSyncExternalStore(subscribe, () => data, () => data);
/** Para las pantallas: el diseño principal solo las muestra cuando los datos ya cargaron. */
export const useStore = () => useData() as Data;
export const useDataError = () => useSyncExternalStore(subscribe, () => error, () => error);

/** Sustituye el elemento con el mismo id o lo añade al final. */
export function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
}

export async function deleteRide(id: string): Promise<void> {
  await update((d) => ({ ...d, rides: d.rides.filter((r) => r.id !== id) }));
  await deleteSamples(id);
}

export async function deleteMotorcycle(id: string): Promise<void> {
  const other = <T extends { motorcycleId: string }>(list: T[]) => list.filter((x) => x.motorcycleId !== id);
  await update((d) => ({
    ...d,
    motorcycles: d.motorcycles.filter((m) => m.id !== id),
    maintenance: other(d.maintenance),
    tires: other(d.tires),
    reminders: other(d.reminders),
    // Los recorridos se conservan sin moto.
    rides: d.rides.map((r) => (r.motorcycleId === id ? { ...r, motorcycleId: null } : r)),
  }));
}

export async function deleteEverything(): Promise<void> {
  await writing;
  for (const k of await storage.keys()) await storage.remove(k);
  data = emptyData();
  emit();
}
