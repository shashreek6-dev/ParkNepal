import * as SecureStore from 'expo-secure-store';
import { p256 } from '@noble/curves/p256';
import { randomBytes } from '@noble/hashes/utils';
import { fromHex, toHex } from './hex';
import { Creds } from '../types';

const CREDS = 'parknepal.creds', PRIV = 'parknepal.devicePrivateKey', REPORTER = 'parknepal.reporterId';

export async function getCreds(): Promise<Creds | null> {
  const raw = await SecureStore.getItemAsync(CREDS);
  return raw ? (JSON.parse(raw) as Creds) : null;
}
export const saveCreds = (c: Creds) => SecureStore.setItemAsync(CREDS, JSON.stringify(c));
export const clearCreds = () => SecureStore.deleteItemAsync(CREDS);

/** The signing key is created once and never leaves the phone; only the public half is uploaded. */
export async function getKeypair(): Promise<{ privateKeyHex: string; publicKeyHex: string }> {
  let priv = await SecureStore.getItemAsync(PRIV);
  if (!priv) {
    priv = toHex(p256.utils.randomPrivateKey());
    await SecureStore.setItemAsync(PRIV, priv);
  }
  return { privateKeyHex: priv, publicKeyHex: toHex(p256.getPublicKey(fromHex(priv), false)) };
}

/** Anonymous per-install id used to attribute (and rate-limit) community reports. */
export async function getReporterId(): Promise<string> {
  let id = await SecureStore.getItemAsync(REPORTER);
  if (!id) { id = 'r-' + toHex(randomBytes(12)); await SecureStore.setItemAsync(REPORTER, id); }
  return id;
}
