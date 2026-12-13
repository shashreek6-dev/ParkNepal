import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getKeys, putPublicKey, workerMe } from '../api/client';
import { API_BASE_URL } from '../config';
import { getKeypair, saveCreds } from '../lib/credentials';
import { refreshKeys } from '../sync/syncService';
import { Creds } from '../types';
import { colors } from '../theme';
import { Button } from '../components/ui';

/** One-time pairing: the admin creates a device (POST /api/admin/devices) and gives the worker the two codes. */
export default function WorkerSetupScreen({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [baseUrl, setBaseUrl] = useState(API_BASE_URL);
  const [deviceId, setDeviceId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    setBusy(true); setError(null);
    try {
      const url = baseUrl.trim().replace(/\/+$/, '');
      const me = await workerMe(url, deviceId.trim(), apiKey.trim());
      const creds: Creds = { baseUrl: url, deviceId: me.deviceId, apiKey: apiKey.trim(), lotId: me.lotId, lotName: me.lotName, capacity: me.capacity };
      const kp = await getKeypair();
      if (!me.hasPublicKey) {
        await putPublicKey(creds, kp.publicKeyHex);
      } else {
        const mine = (await getKeys(creds)).find((k) => k.deviceId === me.deviceId);
        if (mine && mine.publicKeyHex !== kp.publicKeyHex) {
          throw new Error('This device ID is already paired with another phone. Ask the admin for a new one.');
        }
      }
      await saveCreds(creds);
      await refreshKeys();
      onDone();
    } catch (e) {
      setError(e instanceof Error && e.message.startsWith('This device') ? e.message : 'Could not connect. Check the server address and the two codes.');
    } finally { setBusy(false); }
  };

  return (
    <View style={s.wrap}>
      <Pressable onPress={onBack}><Text style={s.back}>‹ Back</Text></Pressable>
      <Text style={s.title}>Pair this phone</Text>
      <Text style={s.sub}>Needs internet once. After that, tickets work offline.</Text>
      <Text style={s.label}>Server address</Text>
      <TextInput style={s.input} value={baseUrl} onChangeText={setBaseUrl} autoCapitalize="none" autoCorrect={false} />
      <Text style={s.label}>Device ID</Text>
      <TextInput style={s.input} value={deviceId} onChangeText={setDeviceId} autoCapitalize="none" autoCorrect={false} placeholder="dev-xxxxxxxx" />
      <Text style={s.label}>Access key</Text>
      <TextInput style={s.input} value={apiKey} onChangeText={setApiKey} autoCapitalize="none" autoCorrect={false} secureTextEntry />
      {error && <Text style={s.error}>{error}</Text>}
      {busy ? <ActivityIndicator color={colors.navy} /> : <Button label="Connect" onPress={connect} disabled={!deviceId || !apiKey} />}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 24, gap: 8 },
  back: { color: colors.navy, fontSize: 16, fontWeight: '600', marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  sub: { color: colors.grey, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: colors.grey, marginTop: 6 },
  input: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  error: { color: colors.red, marginVertical: 6 },
});
