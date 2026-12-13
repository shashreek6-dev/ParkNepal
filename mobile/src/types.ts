export type VehicleType = 'BIKE' | 'CAR';
export type FeeLabel = 'FREE' | 'PAID' | null;
export type Availability = 'LIVE' | 'STALE' | 'UNKNOWN' | 'NOT_TRACKED';

export interface LotView {
  id: number; name: string; lat: number; lng: number; category: string;
  feeLabel: FeeLabel; verification: 'VERIFIED' | 'UNVERIFIED' | 'UNKNOWN'; confidence: number; feeSource: string;
  hasWorkers: boolean; capacity: number | null;
  availability: Availability; freeSpaces: number | null; occupied: number | null;
  lastSeenAt: string | null; distanceMeters: number | null;
}

export interface Creds { baseUrl: string; deviceId: string; apiKey: string; lotId: number; lotName: string; capacity: number | null }

/** One row of the phone's offline log. synced: 0 = waiting to upload, 1 = server has it, 2 = server rejected it. */
export interface LocalEvent {
  eventId: string; ticketId: string; type: 'ENTRY' | 'EXIT'; occurredAt: number;
  vehicleType: VehicleType | null; ticketPayload: string; ticketSig: string; synced: number;
}

export interface SyncResponse {
  acceptedIds: string[]; duplicateIds: string[]; rejected: { eventId: string; reason: string }[];
}
