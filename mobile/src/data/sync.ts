// Sincroniza el dispositivo con la cuenta. La copia local sigue siendo utilizable en todo momento.
import { useSyncExternalStore } from 'react';

import {
  batches, fingerprint, keyOf, pendingChanges, reconcile, RECORD_TYPES, type Change, type Item, type Meta, type RecordType, type Remote,
} from '../domain/sync';
import type { Sample } from '../domain/types';
import { API_URL, api, hasSession } from './api';
import { chunkCount, deleteSamples, readChunk, writeChunk } from './samples';
import { storage } from './storage';
import { load, update, upsert, type Data } from './store';

const KEY = 'sync';
type State = { userId: string; cursor: number; meta: Meta };

export type SyncStatus = { busy: boolean; lastAt: number | null; error: string | null; conflicts: number; otherAccount: boolean };
let status: SyncStatus = { busy: false, lastAt: null, error: null, conflicts: 0, otherAccount: false };
const listeners = new Set<() => void>();
const set = (next: Partial<SyncStatus>) => {
  status = { ...status, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useSyncStatus = () => useSyncExternalStore(subscribe, () => status, () => status);

type RemoteChange = Remote & { type: RecordType; id: string };
type Page = { changes: RemoteChange[]; next: number; more: boolean };
type Result = { type: RecordType; id: string; status: 'APPLIED' | 'CONFLICT'; version: number };
type RideRecord = Item & { sampleChunks?: number };

async function readState(): Promise<State | null> {
  const raw = await storage.get(KEY);
  return raw ? (JSON.parse(raw) as State) : null;
}
const writeState = (state: State) => storage.set(KEY, JSON.stringify(state));

/** Olvida la relación con la cuenta. Los datos locales no se borran. */
export async function resetSync(): Promise<void> {
  await storage.remove(KEY);
  set({ lastAt: null, error: null, conflicts: 0, otherAccount: false });
}

const find = (data: Data, type: RecordType, id: string) => (data[RECORD_TYPES[type]] as Item[]).find((x) => x.id === id);

async function pull(state: State): Promise<number> {
  let conflicts = 0;
  for (let more = true; more; ) {
    const page = await api<Page>('GET', `/sync/changes?since=${state.cursor}`);
    for (const change of page.changes) {
      if (!(change.type in RECORD_TYPES)) continue;
      const key = keyOf(change.type, change.id);
      const { sampleChunks = 0, ...plain } = (change.data ?? {}) as RideRecord;
      const remote: Remote = { ...change, data: change.deleted ? null : (plain as Item) };
      const preview = reconcile(find(await load(), change.type, change.id), state.meta[key], remote);
      // Las posiciones se guardan antes que el recorrido: nunca aparece un recorrido sin trazado.
      if (change.type === 'ride' && preview.action === 'apply') {
        for (let i = 0; i < sampleChunks; i++) {
          await writeChunk(change.id, i, await api<Sample[]>('GET', `/sync/rides/${change.id}/samples/${i}`));
        }
      }
      let removedRide = false;
      await update((d) => {
        // Se decide de nuevo con los datos del momento, por si el piloto editó mientras se descargaba.
        const decision = reconcile(find(d, change.type, change.id), state.meta[key], remote);
        if (decision.entry) state.meta[key] = decision.entry;
        else delete state.meta[key];
        if (decision.conflict) conflicts++;
        const collection = RECORD_TYPES[change.type];
        const list = d[collection] as Item[];
        if (decision.action === 'apply') return { ...d, [collection]: upsert(list, remote.data as Item) };
        if (decision.action === 'remove') {
          removedRide = change.type === 'ride';
          return { ...d, [collection]: list.filter((x) => x.id !== change.id) };
        }
        return d;
      });
      if (removedRide) await deleteSamples(change.id);
    }
    state.cursor = page.next;
    await writeState(state);
    more = page.more;
  }
  return conflicts;
}

/** Devuelve `true` si el servidor rechazó algún cambio por estar desactualizado. */
async function push(state: State): Promise<boolean> {
  const pending: Change[] = [];
  for (const change of pendingChanges(await load(), state.meta)) {
    if (change.type !== 'ride' || change.deleted) {
      pending.push(change);
      continue;
    }
    const chunks = await chunkCount(change.id);
    if (change.baseVersion === 0) {
      for (let i = 0; i < chunks; i++) {
        await api('PUT', `/sync/rides/${change.id}/samples/${i}`, await readChunk(change.id, i));
      }
    }
    pending.push({ ...change, data: { ...change.data, sampleChunks: chunks } as RideRecord });
  }
  let rejected = false;
  for (const batch of batches(pending)) {
    const { results } = await api<{ results: Result[] }>('POST', '/sync/changes', { changes: batch });
    results.forEach((result, i) => {
      if (result.status !== 'APPLIED') {
        rejected = true;
        return;
      }
      const sent = batch[i];
      const key = keyOf(sent.type, sent.id);
      if (sent.deleted) delete state.meta[key];
      else {
        const { sampleChunks: _, ...plain } = sent.data as RideRecord;
        state.meta[key] = { v: result.version, h: fingerprint(plain) };
      }
    });
    await writeState(state);
  }
  return rejected;
}

let running: Promise<void> | null = null;

export function syncNow(): Promise<void> {
  running ??= (async () => {
    set({ busy: true, error: null });
    try {
      const me = await api<{ id: string }>('GET', '/me');
      const saved = await readState();
      if (saved && saved.userId !== me.id) {
        set({ otherAccount: true });
        throw new Error('Los datos de este dispositivo estaban sincronizados con otra cuenta.');
      }
      const state = saved ?? { userId: me.id, cursor: 0, meta: {} };
      let conflicts = 0;
      let rejected = true;
      for (let round = 0; rejected && round < 3; round++) {
        conflicts += await pull(state);
        rejected = await push(state);
      }
      if (rejected) throw new Error('Quedan cambios sin enviar. Vuelve a sincronizar.');
      set({ lastAt: Date.now(), conflicts, otherAccount: false });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) });
      throw e;
    } finally {
      set({ busy: false });
      running = null;
    }
  })();
  return running;
}

/** Sincronización automática: silenciosa; el estado queda visible en la pantalla de cuenta. */
export async function syncIfSignedIn(): Promise<void> {
  if (API_URL && (await hasSession())) await syncNow().catch(() => {});
}
