// Offline-signed tickets. MUST stay byte-compatible with backend TicketVerifier.java:
//   payload   = v1|ticketId|lotId|deviceId|issuedAtEpochSeconds|vehicleType
//   signature = ECDSA P-256 over SHA-256(UTF-8 payload), raw 64 bytes (r||s), hex
//   QR text   = payload + "~" + signatureHex
import { p256 } from '@noble/curves/p256';
import { sha256 } from '@noble/hashes/sha256';
import { randomBytes, utf8ToBytes } from '@noble/hashes/utils';
import { fromHex, toHex } from './hex';
import { VehicleType } from '../types';

export interface TicketFields { ticketId: string; lotId: number; deviceId: string; issuedAt: number; vehicleType: VehicleType }

/** Random IDs are generated on the phone, so two offline phones can never clash. */
export const newId = (prefix: string): string => prefix + toHex(randomBytes(8));

export function buildPayload(t: TicketFields): string {
  return ['v1', t.ticketId, t.lotId, t.deviceId, t.issuedAt, t.vehicleType].join('|');
}

export function parsePayload(payload: string): TicketFields | null {
  const p = payload.split('|');
  if (p.length !== 6 || p[0] !== 'v1') return null;
  const lotId = Number(p[2]), issuedAt = Number(p[4]);
  if (!Number.isFinite(lotId) || !Number.isFinite(issuedAt)) return null;
  if (p[5] !== 'BIKE' && p[5] !== 'CAR') return null;
  return { ticketId: p[1], lotId, deviceId: p[3], issuedAt, vehicleType: p[5] as VehicleType };
}

export function signPayload(payload: string, privateKeyHex: string): string {
  const digest = sha256(utf8ToBytes(payload));
  return toHex(p256.sign(digest, fromHex(privateKeyHex)).toCompactRawBytes());
}

export function verifySignature(payload: string, signatureHex: string, publicKeyHex: string): boolean {
  try {
    return p256.verify(fromHex(signatureHex), sha256(utf8ToBytes(payload)), fromHex(publicKeyHex));
  } catch {
    return false;
  }
}

export const toQr = (payload: string, sigHex: string): string => `${payload}~${sigHex}`;

export function fromQr(qr: string): { payload: string; sigHex: string } | null {
  const i = qr.lastIndexOf('~');
  return i < 0 ? null : { payload: qr.slice(0, i), sigHex: qr.slice(i + 1) };
}
