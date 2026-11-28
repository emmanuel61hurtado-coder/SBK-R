// Reglas de sincronización, sin red ni almacenamiento.
export const RECORD_TYPES = {
  ride: 'rides',
  motorcycle: 'motorcycles',
  maintenance: 'maintenance',
  tire: 'tires',
  reminder: 'reminders',
  circuit: 'circuits',
  zone: 'zones',
} as const;

export type RecordType = keyof typeof RECORD_TYPES;
export type Item = { id: string };
export type Collections = Record<(typeof RECORD_TYPES)[RecordType], readonly Item[]>;

/** Última versión conocida del servidor y huella de su contenido. */
export type Entry = { v: number; h: string };
export type Meta = Record<string, Entry>;

export type Change = { type: RecordType; id: string; baseVersion: number; deleted: boolean; data?: Item };
export type Remote = { version: number; deleted: boolean; data: Item | null };

export const keyOf = (type: RecordType, id: string) => `${type}:${id}`;

/** JSON con claves ordenadas: el servidor puede devolverlas en otro orden. */
export function canonical(value: unknown): string {
  const plain = JSON.parse(JSON.stringify(value));
  const sort = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sort)
      : v !== null && typeof v === 'object'
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort((v as Record<string, unknown>)[k])]))
        : v;
  return JSON.stringify(sort(plain));
}

/** Huella FNV-1a de 32 bits más la longitud. Solo detecta cambios; no es criptográfica. */
export function fingerprint(value: unknown): string {
  const text = canonical(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return `${(hash >>> 0).toString(16)}-${text.length}`;
}

export function pendingChanges(data: Collections, meta: Meta): Change[] {
  const changes: Change[] = [];
  const present = new Set<string>();
  for (const type of Object.keys(RECORD_TYPES) as RecordType[]) {
    for (const item of data[RECORD_TYPES[type]]) {
      const key = keyOf(type, item.id);
      present.add(key);
      if (meta[key]?.h !== fingerprint(item)) {
        changes.push({ type, id: item.id, baseVersion: meta[key]?.v ?? 0, deleted: false, data: item });
      }
    }
  }
  for (const [key, entry] of Object.entries(meta)) {
    if (present.has(key)) continue;
    const split = key.indexOf(':');
    changes.push({ type: key.slice(0, split) as RecordType, id: key.slice(split + 1), baseVersion: entry.v, deleted: true });
  }
  return changes;
}

export type Decision = {
  action: 'keep' | 'apply' | 'remove';
  /** `null` elimina la entrada. */
  entry: Entry | null;
  conflict: boolean;
};

/**
 * Qué hacer con un cambio del servidor. Si ambos lados cambiaron: un borrado gana;
 * entre dos ediciones se conserva la local, que se enviará encima.
 */
export function reconcile(local: Item | undefined, known: Entry | undefined, remote: Remote): Decision {
  if (known && remote.version <= known.v) return { action: 'keep', entry: known, conflict: false };
  const remoteEntry = remote.deleted ? null : { v: remote.version, h: fingerprint(remote.data) };
  const same = remote.deleted ? !local : !!local && fingerprint(local) === remoteEntry!.h;
  if (same) return { action: 'keep', entry: remoteEntry, conflict: false };

  const changedHere = local ? !known || fingerprint(local) !== known.h : !!known;
  if (!changedHere) return { action: remote.deleted ? 'remove' : 'apply', entry: remoteEntry, conflict: false };
  if (remote.deleted) return { action: 'remove', entry: null, conflict: true };
  // Borrado aquí y editado allí: se mantiene el borrado y se envía sobre la versión nueva.
  if (!local) return { action: 'keep', entry: { v: remote.version, h: '' }, conflict: true };
  return { action: 'keep', entry: remoteEntry, conflict: true };
}

/** Agrupa los envíos para respetar los límites del servidor. */
export function batches(changes: Change[], maxItems = 50, maxChars = 600_000): Change[][] {
  const out: Change[][] = [];
  let size = 0;
  for (const change of changes) {
    const length = JSON.stringify(change).length;
    const last = out[out.length - 1];
    if (!last || last.length >= maxItems || size + length > maxChars) {
      out.push([change]);
      size = length;
    } else {
      last.push(change);
      size += length;
    }
  }
  return out;
}
