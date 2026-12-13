import { API_BASE_URL, USE_MOCK_DATA } from '../config';
import { Creds, LotView, SyncResponse } from '../types';

async function request<T>(baseUrl: string, path: string, init: RequestInit = {}, timeoutMs = 10000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(baseUrl + path, {
      ...init,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...((init.headers as Record<string, string>) ?? {}) },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (res.status === 204 ? undefined : await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const auth = (c: Creds) => ({ 'X-Device-Id': c.deviceId, 'X-Api-Key': c.apiKey });

// ---- sample data, used only while USE_MOCK_DATA is true in config.ts ----
const MOCK_LOTS: LotView[] = [
  { id: 1, name: 'Sample Lot - New Road', lat: 27.7048, lng: 85.312, category: 'PARKING', feeLabel: 'PAID', verification: 'UNVERIFIED', confidence: 1, feeSource: 'OSM', hasWorkers: false, capacity: 60, availability: 'NOT_TRACKED', freeSpaces: null, occupied: null, lastSeenAt: null, distanceMeters: 450 },
  { id: 2, name: 'Sample Mall Parking - Durbar Marg', lat: 27.7125, lng: 85.318, category: 'MALL', feeLabel: 'FREE', verification: 'VERIFIED', confidence: 0.9, feeSource: 'COMMUNITY', hasWorkers: false, capacity: 120, availability: 'NOT_TRACKED', freeSpaces: null, occupied: null, lastSeenAt: null, distanceMeters: 900 },
  { id: 4, name: 'Demo Lot - Patan (live)', lat: 27.6735, lng: 85.325, category: 'PARKING', feeLabel: 'PAID', verification: 'UNVERIFIED', confidence: 1, feeSource: 'OSM', hasWorkers: true, capacity: 50, availability: 'LIVE', freeSpaces: 24, occupied: 26, lastSeenAt: new Date().toISOString(), distanceMeters: 1200 },
  { id: 5, name: 'Demo Lot - Thamel (stale)', lat: 27.7154, lng: 85.3123, category: 'PARKING', feeLabel: 'FREE', verification: 'UNVERIFIED', confidence: 1, feeSource: 'OSM', hasWorkers: true, capacity: 40, availability: 'STALE', freeSpaces: 12, occupied: 28, lastSeenAt: new Date(Date.now() - 6 * 60000).toISOString(), distanceMeters: 700 },
];

// ---- driver (public) ----
export const getNearby = async (lat: number, lng: number, radius = 1500): Promise<LotView[]> =>
  USE_MOCK_DATA
    ? MOCK_LOTS
    : request<LotView[]>(API_BASE_URL, `/api/lots/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);

export const postReport = async (lotId: number, reporterId: string, label: 'FREE' | 'PAID'): Promise<LotView> =>
  USE_MOCK_DATA
    ? (MOCK_LOTS.find((l) => l.id === lotId) ?? MOCK_LOTS[0])
    : request<LotView>(API_BASE_URL, `/api/lots/${lotId}/reports`, { method: 'POST', body: JSON.stringify({ reporterId, label }) });

// ---- worker (device credentials) ----
export const workerMe = (baseUrl: string, deviceId: string, apiKey: string) =>
  request<{ deviceId: string; lotId: number; lotName: string; capacity: number | null; hasPublicKey: boolean }>(
    baseUrl, '/api/worker/me', { headers: { 'X-Device-Id': deviceId, 'X-Api-Key': apiKey } });

export const putPublicKey = (c: Creds, publicKeyHex: string) =>
  request<void>(c.baseUrl, '/api/worker/public-key', { method: 'PUT', headers: auth(c), body: JSON.stringify({ publicKeyHex }) });

export const heartbeat = (c: Creds) => request<void>(c.baseUrl, '/api/worker/heartbeat', { method: 'POST', headers: auth(c) }, 5000);

export const getKeys = (c: Creds) =>
  request<{ deviceId: string; publicKeyHex: string }[]>(c.baseUrl, '/api/worker/keys', { headers: auth(c) });

export const syncEvents = (c: Creds, events: object[]) =>
  request<SyncResponse>(c.baseUrl, '/api/worker/events/sync', { method: 'POST', headers: auth(c), body: JSON.stringify({ events }) }, 20000);