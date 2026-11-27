// Android e iOS: almacén clave-valor sobre SQLite.
import Storage from 'expo-sqlite/kv-store';

import type { KeyValueStore } from './storage.types';

export const storage: KeyValueStore = {
  get: (key) => Storage.getItem(key),
  set: async (key, value) => {
    await Storage.setItem(key, value);
  },
  remove: async (key) => {
    await Storage.removeItem(key);
  },
  keys: async () => [...(await Storage.getAllKeys())],
};
