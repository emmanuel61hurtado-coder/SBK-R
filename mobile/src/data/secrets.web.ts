// Navegador: no existe un almacén seguro. La sesión queda en IndexedDB, legible por scripts de la
// misma página; por eso la app no carga código de terceros en tiempo de ejecución.
import { storage } from './storage';

const KEY = 'session';

export const secrets = {
  read: () => storage.get(KEY),
  write: (value: string) => storage.set(KEY, value),
  clear: () => storage.remove(KEY),
};
