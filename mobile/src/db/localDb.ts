// The phone's own database (SQLite). Everything the worker does lands here FIRST, so it works with no internet.
import * as SQLite from 'expo-sqlite';
import { LocalEvent } from '../types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | undefined;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const d = await SQLite.openDatabaseAsync('parknepal.db');
  await d.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS events (
      event_id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL, type TEXT NOT NULL,
      occurred_at INTEGER NOT NULL, vehicle_type TEXT,
      ticket_payload TEXT NOT NULL, ticket_sig TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_events_synced ON events (synced);
    CREATE INDEX IF NOT EXISTS idx_events_ticket ON events (ticket_id);
    CREATE TABLE IF NOT EXISTS device_keys (device_id TEXT PRIMARY KEY, public_key_hex TEXT NOT NULL);
  `);
  return d;
}

/** Opens (and creates) the local database once, then reuses it. */
function db(): Promise<SQLite.SQLiteDatabase> {
  dbPromise = dbPromise ?? open();
  return dbPromise;
}

export async function addEvent(e: Omit<LocalEvent, 'synced'>): Promise<void> {
  await (await db()).runAsync(
    'INSERT OR IGNORE INTO events (event_id, ticket_id, type, occurred_at, vehicle_type, ticket_payload, ticket_sig, synced) VALUES (?, ?, ?, ?, ?, ?, ?, 0)',
    [e.eventId, e.ticketId, e.type, e.occurredAt, e.vehicleType, e.ticketPayload, e.ticketSig],
  );
}

export async function getUnsynced(limit: number): Promise<LocalEvent[]> {
  const rows = await (await db()).getAllAsync<any>('SELECT * FROM events WHERE synced = 0 ORDER BY occurred_at LIMIT ?', [limit]);
  return rows.map((r) => ({
    eventId: r.event_id, ticketId: r.ticket_id, type: r.type, occurredAt: r.occurred_at,
    vehicleType: r.vehicle_type, ticketPayload: r.ticket_payload, ticketSig: r.ticket_sig, synced: r.synced,
  }));
}

/** status 1 = server confirmed (accepted or duplicate), 2 = server rejected. Only called AFTER the server replied. */
export async function markSynced(ids: string[], status: 1 | 2): Promise<void> {
  if (ids.length === 0) return;
  const d = await db();
  await d.withTransactionAsync(async () => {
    for (const id of ids) await d.runAsync('UPDATE events SET synced = ? WHERE event_id = ?', [status, id]);
  });
}

export async function countPending(): Promise<number> {
  const r = await (await db()).getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM events WHERE synced = 0');
  return r?.c ?? 0;
}

/** Vehicles inside according to THIS phone's log: tickets with no exit event. */
export async function countOccupiedLocal(): Promise<number> {
  const r = await (await db()).getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) AS c FROM (SELECT ticket_id FROM events GROUP BY ticket_id HAVING SUM(CASE WHEN type = 'EXIT' THEN 1 ELSE 0 END) = 0)",
  );
  return r?.c ?? 0;
}

export async function hasExit(ticketId: string): Promise<boolean> {
  const r = await (await db()).getFirstAsync<{ c: number }>("SELECT COUNT(*) AS c FROM events WHERE ticket_id = ? AND type = 'EXIT'", [ticketId]);
  return (r?.c ?? 0) > 0;
}

export async function saveKeys(keys: { deviceId: string; publicKeyHex: string }[]): Promise<void> {
  const d = await db();
  await d.withTransactionAsync(async () => {
    for (const k of keys) await d.runAsync('INSERT OR REPLACE INTO device_keys (device_id, public_key_hex) VALUES (?, ?)', [k.deviceId, k.publicKeyHex]);
  });
}

export async function getPublicKey(deviceId: string): Promise<string | null> {
  const r = await (await db()).getFirstAsync<{ public_key_hex: string }>('SELECT public_key_hex FROM device_keys WHERE device_id = ?', [deviceId]);
  return r?.public_key_hex ?? null;
}
