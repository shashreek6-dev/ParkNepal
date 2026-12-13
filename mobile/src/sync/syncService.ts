import * as api from '../api/client';
import { SYNC_BATCH } from '../config';
import { getUnsynced, markSynced, saveKeys } from '../db/localDb';
import { getCreds } from '../lib/credentials';

/** "I'm alive". Returns false when the server cannot be reached (= this phone is effectively offline). */
export async function sendHeartbeat(): Promise<boolean> {
  const c = await getCreds();
  if (!c) return false;
  try { await api.heartbeat(c); return true; } catch { return false; }
}

/**
 * Uploads the outbox in batches. Rows are only marked synced AFTER the server answers, so a dropped
 * connection just means the same rows are sent again later (the server ignores repeats).
 */
export async function syncNow(): Promise<{ ok: boolean; sent: number; rejected: number }> {
  const c = await getCreds();
  if (!c) return { ok: false, sent: 0, rejected: 0 };
  let sent = 0, rejected = 0;
  try {
    for (let i = 0; i < 50; i++) {
      const batch = await getUnsynced(SYNC_BATCH);
      if (batch.length === 0) break;
      const res = await api.syncEvents(c, batch.map((e) => ({
        eventId: e.eventId, ticketId: e.ticketId, type: e.type, occurredAt: e.occurredAt,
        ticketPayload: e.ticketPayload, ticketSignature: e.ticketSig,
      })));
      const confirmed = [...res.acceptedIds, ...res.duplicateIds];
      await markSynced(confirmed, 1);
      await markSynced(res.rejected.map((r) => r.eventId), 2);
      sent += confirmed.length;
      rejected += res.rejected.length;
      if (confirmed.length + res.rejected.length === 0) break;   // safety: never loop forever
    }
    return { ok: true, sent, rejected };
  } catch {
    return { ok: false, sent, rejected };
  }
}

/** Downloads the public keys of this lot's phones so tickets can be verified offline. */
export async function refreshKeys(): Promise<void> {
  const c = await getCreds();
  if (!c) return;
  try { await saveKeys(await api.getKeys(c)); } catch { /* offline: keep the cached keys */ }
}
