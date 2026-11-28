// Las posiciones se guardan por bloques para que cada escritura sea pequeña.
import type { Sample } from '../domain/types';
import { storage } from './storage';

export const CHUNK = 300;
const key = (rideId: string, index: number) => `samples:${rideId}:${index}`;

export async function readSamples(rideId: string): Promise<Sample[]> {
  const out: Sample[] = [];
  for (let i = 0; ; i++) {
    const raw = await storage.get(key(rideId, i));
    if (raw === null) return out;
    out.push(...(JSON.parse(raw) as Sample[]));
  }
}

export async function appendSamples(rideId: string, count: number, added: Sample[]): Promise<void> {
  let index = Math.floor(count / CHUNK);
  const stored = await storage.get(key(rideId, index));
  let block: Sample[] = stored ? JSON.parse(stored) : [];
  for (const sample of added) {
    if (block.length >= CHUNK) {
      await storage.set(key(rideId, index), JSON.stringify(block));
      index++;
      block = [];
    }
    block.push(sample);
  }
  await storage.set(key(rideId, index), JSON.stringify(block));
}

export async function readChunk(rideId: string, index: number): Promise<Sample[]> {
  const raw = await storage.get(key(rideId, index));
  return raw ? (JSON.parse(raw) as Sample[]) : [];
}

export const writeChunk = (rideId: string, index: number, samples: Sample[]) =>
  storage.set(key(rideId, index), JSON.stringify(samples));

export async function chunkCount(rideId: string): Promise<number> {
  const prefix = `samples:${rideId}:`;
  return (await storage.keys()).filter((k) => k.startsWith(prefix)).length;
}

export async function deleteSamples(rideId: string): Promise<void> {
  const prefix = `samples:${rideId}:`;
  for (const k of await storage.keys()) if (k.startsWith(prefix)) await storage.remove(k);
}
