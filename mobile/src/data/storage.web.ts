// Web: IndexedDB (localStorage se queda corto para los recorridos).
import type { KeyValueStore } from './storage.types';

const DB = 'trazada';
const STORE = 'kv';
let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    // Pide al navegador que no borre los datos si falta espacio. Puede negarse.
    navigator.storage?.persist?.().catch(() => {});
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      opening = null;
      reject(request.error);
    };
  });
  return opening;
}

/** Resuelve cuando la transacción se confirma, no solo cuando la petición responde. */
async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = op(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const storage: KeyValueStore = {
  get: async (key) => ((await run('readonly', (s) => s.get(key))) as string | undefined) ?? null,
  set: async (key, value) => {
    await run('readwrite', (s) => s.put(value, key));
  },
  remove: async (key) => {
    await run('readwrite', (s) => s.delete(key));
  },
  keys: async () => (await run('readonly', (s) => s.getAllKeys())).map(String),
};
