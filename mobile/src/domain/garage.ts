import type { Maintenance, Motorcycle, Reminder, Ride } from './types.ts';

const SOON_DAYS = 15;
const SOON_M = 500_000;

/**
 * Odómetro estimado: la última lectura anotada en un mantenimiento (o el valor inicial)
 * más la distancia grabada después de esa fecha.
 */
export function odometerM(bike: Motorcycle, rides: Ride[], maintenance: Maintenance[]): number {
  const readings = maintenance
    .filter((m) => m.motorcycleId === bike.id && m.odometerM !== null)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.odometerM as number) - (a.odometerM as number));
  const base = readings[0]?.odometerM ?? bike.initialOdometerM;
  // La lectura se considera tomada al final de su día.
  const since = readings[0] ? Date.parse(`${readings[0].date}T23:59:59`) : 0;
  return (
    base +
    rides
      .filter((r) => r.motorcycleId === bike.id && r.startedAt > since)
      .reduce((sum, r) => sum + r.summary.distanceM, 0)
  );
}

export type ReminderStatus = 'DONE' | 'OVERDUE' | 'SOON' | 'OK';

export function reminderStatus(r: Reminder, today: string, currentOdometerM: number): ReminderStatus {
  if (r.done) return 'DONE';
  const days = r.dueDate === null ? null : (Date.parse(r.dueDate) - Date.parse(today)) / 86_400_000;
  const left = r.dueOdometerM === null ? null : r.dueOdometerM - currentOdometerM;
  if ((days !== null && days < 0) || (left !== null && left <= 0)) return 'OVERDUE';
  if ((days !== null && days <= SOON_DAYS) || (left !== null && left <= SOON_M)) return 'SOON';
  return 'OK';
}

export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Marca como hecho; si se repite, devuelve el recordatorio reprogramado. */
export function completeReminder(r: Reminder, today: string, currentOdometerM: number): Reminder {
  if (r.repeatMonths === null && r.repeatM === null) return { ...r, done: true };
  return {
    ...r,
    dueDate: r.repeatMonths === null ? null : addMonths(today, r.repeatMonths),
    dueOdometerM: r.repeatM === null ? null : Math.round(currentOdometerM + r.repeatM),
  };
}
