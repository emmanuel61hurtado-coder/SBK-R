/** Tipos del dominio. Unidades SI: metros, segundos, m/s. `null` significa "sin dato", nunca cero. */

export type Coordinate = { lat: number; lon: number };

export type Sample = Coordinate & {
  /** Milisegundos desde epoch. */
  t: number;
  alt: number | null;
  /** Precisión horizontal en metros. */
  acc: number | null;
  speed: number | null;
  heading: number | null;
  mock: boolean;
  /** Aumenta tras cada pausa: nunca se unen puntos de segmentos distintos. */
  segment: number;
};

export type Point = Coordinate & {
  /** Segundos desde el inicio. */
  t: number;
  distance: number;
  speed: number | null;
  alt: number | null;
  /** Aceleración longitudinal estimada (m/s²). */
  accel: number | null;
  /** Inclinación estimada en grados: negativa a la izquierda, positiva a la derecha. */
  lean: number | null;
  segment: number;
};

export type Quality = 'GOOD' | 'FAIR' | 'POOR' | 'INVALID';

export type Summary = {
  durationS: number;
  movingS: number;
  distanceM: number;
  avgSpeedMps: number | null;
  maxSpeedMps: number | null;
  maxLeanLeftDeg: number | null;
  maxLeanRightDeg: number | null;
  maxAccelMps2: number | null;
  maxBrakeMps2: number | null;
  ascentM: number | null;
  quality: Quality;
  qualityReasons: string[];
  algorithmVersion: string;
};

export type RideMode = 'ROAD' | 'TRACK';

export type Ride = {
  id: string;
  mode: RideMode;
  title: string;
  notes: string;
  favorite: boolean;
  motorcycleId: string | null;
  circuitId: string | null;
  startedAt: number;
  endedAt: number;
  pausedMs: number;
  summary: Summary;
  /** Vueltas que el piloto descartó. */
  excludedLaps?: number[];
};

export type Line = { a: Coordinate; b: Coordinate; headingDeg: number };

export type Circuit = { id: string; name: string; finishLine: Line; sectors: Line[] };

export type Lap = {
  number: number;
  startedOffsetMs: number;
  durationMs: number;
  uncertaintyMs: number;
  sectorMs: number[];
  maxSpeedMps: number | null;
  valid: boolean;
  invalidReason: string | null;
};

export type Motorcycle = {
  id: string;
  brand: string;
  model: string;
  year: number;
  nickname: string;
  displacementCc: number | null;
  initialOdometerM: number;
  notes: string;
};

export type Maintenance = {
  id: string;
  motorcycleId: string;
  /** AAAA-MM-DD */
  date: string;
  type: string;
  odometerM: number | null;
  cost: number | null;
  parts: string;
  notes: string;
};

export type Tire = {
  id: string;
  motorcycleId: string;
  brand: string;
  model: string;
  mountedOn: string;
  frontKpa: number | null;
  rearKpa: number | null;
  removedOn: string | null;
};

export type Reminder = {
  id: string;
  motorcycleId: string;
  title: string;
  dueDate: string | null;
  dueOdometerM: number | null;
  repeatMonths: number | null;
  repeatM: number | null;
  done: boolean;
};

export type PrivacyZone = Coordinate & { id: string; name: string; radiusM: number };
