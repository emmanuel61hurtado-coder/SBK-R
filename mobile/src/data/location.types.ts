import type { Sample } from '../domain/types';

export type Fix = Omit<Sample, 'segment'>;
export type Sink = (fixes: Fix[]) => void | Promise<void>;
export type Permission = { ok: true } | { ok: false; reason: string };

export type LocationSource = {
  /** `true` si puede seguir grabando con la app en segundo plano. */
  background: boolean;
  setSink(sink: Sink, onError: (message: string) => void): void;
  requestPermission(): Promise<Permission>;
  /** Una posición para informar de la precisión antes de empezar. */
  probe(): Promise<Fix>;
  start(): Promise<void>;
  stop(): Promise<void>;
  isRunning(): Promise<boolean>;
};
