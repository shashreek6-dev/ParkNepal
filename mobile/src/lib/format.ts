import { LotView } from '../types';

export function agoText(iso: string | null): string {
  if (!iso) return 'never';
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return 'just now';
  return m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`;
}

export const feeText = (l: LotView): string => (l.feeLabel === 'FREE' ? 'Free' : l.feeLabel === 'PAID' ? 'Paid' : 'Fee unknown');

export function sourceText(l: LotView): string {
  if (l.verification === 'VERIFIED') return 'Verified by community';
  return l.feeSource === 'OSM' ? 'From OpenStreetMap' : 'Unverified';
}

/** null for lots without workers: they have no availability information at all. */
export function availabilityText(l: LotView): string | null {
  switch (l.availability) {
    case 'LIVE': return l.freeSpaces != null ? `${l.freeSpaces} spaces free · Live` : 'Live';
    case 'STALE': return `${l.freeSpaces ?? '?'} free · updated ${agoText(l.lastSeenAt)}`;
    case 'UNKNOWN': return `Availability unknown · last update ${agoText(l.lastSeenAt)}`;
    default: return null;
  }
}
