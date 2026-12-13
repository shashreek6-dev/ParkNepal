import { addEvent, getPublicKey, hasExit } from '../db/localDb';
import { getKeypair } from '../lib/credentials';
import { calcFee, durationMinutes } from '../lib/fees';
import { buildPayload, fromQr, newId, parsePayload, signPayload, TicketFields, toQr, verifySignature } from '../lib/ticket';
import { Creds, VehicleType } from '../types';

/** ENTRY: sign a new ticket and save it in the local log. No network involved. */
export async function issueTicket(c: Creds, vehicle: VehicleType): Promise<{ qr: string; ticketId: string; issuedAt: number }> {
  const { privateKeyHex } = await getKeypair();
  const issuedAt = Math.floor(Date.now() / 1000);
  const ticketId = newId('T-');
  const payload = buildPayload({ ticketId, lotId: c.lotId, deviceId: c.deviceId, issuedAt, vehicleType: vehicle });
  const sig = signPayload(payload, privateKeyHex);
  await addEvent({ eventId: newId('E-'), ticketId, type: 'ENTRY', occurredAt: issuedAt, vehicleType: vehicle, ticketPayload: payload, ticketSig: sig });
  return { qr: toQr(payload, sig), ticketId, issuedAt };
}

export type ExitCheck =
  | { ok: true; ticket: TicketFields; payload: string; sigHex: string; minutes: number; fee: number }
  | { ok: false; reason: string };

/** EXIT step 1: verify the scanned QR entirely offline (signature + lot + not already used) and price it. */
export async function checkExit(c: Creds, qr: string): Promise<ExitCheck> {
  const parts = fromQr(qr);
  const ticket = parts ? parsePayload(parts.payload) : null;
  if (!parts || !ticket) return { ok: false, reason: 'This is not a ParkNepal ticket.' };
  if (ticket.lotId !== c.lotId) return { ok: false, reason: 'This ticket belongs to a different lot.' };

  const key = ticket.deviceId === c.deviceId ? (await getKeypair()).publicKeyHex : await getPublicKey(ticket.deviceId);
  if (!key) return { ok: false, reason: 'Signer unknown. Connect to the internet once to download the lot keys.' };
  if (!verifySignature(parts.payload, parts.sigHex, key)) return { ok: false, reason: 'Invalid or forged ticket.' };
  if (await hasExit(ticket.ticketId)) return { ok: false, reason: 'This ticket was already used to exit.' };

  const minutes = durationMinutes(ticket.issuedAt, Math.floor(Date.now() / 1000));
  return { ok: true, ticket, payload: parts.payload, sigHex: parts.sigHex, minutes, fee: calcFee(minutes, ticket.vehicleType) };
}

/** EXIT step 2: after the worker confirms, record the exit in the local log. */
export async function confirmExit(check: Extract<ExitCheck, { ok: true }>): Promise<void> {
  await addEvent({
    eventId: newId('E-'), ticketId: check.ticket.ticketId, type: 'EXIT', occurredAt: Math.floor(Date.now() / 1000),
    vehicleType: check.ticket.vehicleType, ticketPayload: check.payload, ticketSig: check.sigHex,
  });
}
