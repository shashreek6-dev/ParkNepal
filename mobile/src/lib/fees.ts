import { GRACE_MINUTES, RATES } from '../config';
import { VehicleType } from '../types';

export const durationMinutes = (fromSec: number, toSec: number): number => Math.max(0, Math.round((toSec - fromSec) / 60));

/** Rs per started hour after a short grace period. Works offline: the entry time is inside the ticket. */
export function calcFee(minutes: number, v: VehicleType): number {
  return minutes <= GRACE_MINUTES ? 0 : Math.ceil(minutes / 60) * RATES[v];
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
