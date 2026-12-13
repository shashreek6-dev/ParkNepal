import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { HEARTBEAT_MS } from '../config';
import { countOccupiedLocal, countPending } from '../db/localDb';
import { clearCreds } from '../lib/credentials';
import { activePrinter } from '../printer/TicketPrinter';
import { refreshKeys, sendHeartbeat, syncNow } from '../sync/syncService';
import { issueTicket } from '../worker/tickets';
import { Creds, VehicleType } from '../types';
import { colors } from '../theme';
import { Button, Pill } from '../components/ui';
import ScanExitScreen from './ScanExitScreen';

export default function WorkerHomeScreen({ creds, onBack, onSignOut }: { creds: Creds; onBack: () => void; onSignOut: () => void }) {
  const [occupied, setOccupied] = useState(0);
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState<boolean | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{ qr: string; ticketId: string; vehicle: VehicleType; issuedAt: number } | null>(null);
  const [scanning, setScanning] = useState(false);

  const refresh = useCallback(async () => {
    setOccupied(await countOccupiedLocal());
    setPending(await countPending());
  }, []);

  // Every 30 s: heartbeat ("I'm alive"), then upload anything waiting. Both fail quietly when offline.
  const tick = useCallback(async () => {
    const alive = await sendHeartbeat();
    setOnline(alive);
    if (alive) {
      const r = await syncNow();
      if (r.ok) setLastSync(new Date().toLocaleTimeString());
      await refreshKeys();
    }
    await refresh();
  }, [refresh]);

  useEffect(() => { refresh(); tick(); const t = setInterval(tick, HEARTBEAT_MS); return () => clearInterval(t); }, [refresh, tick]);

  const newEntry = async (vehicle: VehicleType) => {
    const t = await issueTicket(creds, vehicle);
    setTicket({ qr: t.qr, ticketId: t.ticketId, vehicle, issuedAt: t.issuedAt });
    await refresh();
  };

  const closeTicket = async () => {
    if (ticket) await activePrinter.print({ ticketId: ticket.ticketId, vehicleType: ticket.vehicle, issuedAt: ticket.issuedAt, qr: ticket.qr });
    setTicket(null);
  };

  if (scanning) return <ScanExitScreen creds={creds} onClose={() => { setScanning(false); refresh(); }} />;

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Pressable onPress={onBack}><Text style={s.back}>‹ Back</Text></Pressable>
      <Text style={s.title}>{creds.lotName}</Text>
      <View style={s.statusRow}>
        <Pill text={online === null ? 'Checking...' : online ? 'Online' : 'Offline: working locally'} bg={online ? '#DCFCE7' : '#FEF3C7'} fg={online ? '#166534' : '#92400E'} />
        <Text style={s.small}>{pending} waiting to upload{lastSync ? ` · last sync ${lastSync}` : ''}</Text>
      </View>

      <View style={s.count}>
        <Text style={s.countNum}>{occupied}</Text>
        <Text style={s.countLabel}>{creds.capacity ? `inside, of ${creds.capacity} spaces` : 'vehicles inside'}</Text>
        <Text style={s.small}>Counted from this phone's log</Text>
      </View>

      <Text style={s.section}>New entry</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Button label="Bike" onPress={() => newEntry('BIKE')} /></View>
        <View style={{ flex: 1 }}><Button label="Car" onPress={() => newEntry('CAR')} /></View>
      </View>
      <Text style={s.section}>Exit</Text>
      <Button label="Scan ticket to exit" kind="outline" onPress={() => setScanning(true)} />
      <Text style={s.section}>Connection</Text>
      <Button label="Sync now" kind="outline" onPress={async () => {
        const r = await syncNow(); await refresh();
        Alert.alert(r.ok ? 'Synced' : 'Offline', r.ok ? `${r.sent} uploaded, ${r.rejected} rejected.` : 'No connection. Your data is safe on this phone.');
      }} />
      <Pressable onPress={async () => { await clearCreds(); onSignOut(); }}><Text style={s.signOut}>Unpair this phone</Text></Pressable>

      <Modal visible={!!ticket} animationType="slide" onRequestClose={closeTicket}>
        {ticket && (
          <View style={s.ticket}>
            <Text style={s.title}>Ticket</Text>
            <Text style={s.small}>{ticket.vehicle} · {new Date(ticket.issuedAt * 1000).toLocaleTimeString()}</Text>
            <View style={{ padding: 16, backgroundColor: colors.white, borderRadius: 16, marginVertical: 20 }}>
              <QRCode value={ticket.qr} size={260} />
            </View>
            <Text style={s.small}>{ticket.ticketId}</Text>
            <View style={{ alignSelf: 'stretch', marginTop: 24 }}><Button label="Done" onPress={closeTicket} /></View>
          </View>
        )}
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 12 },
  back: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  small: { fontSize: 12, color: colors.grey },
  count: { backgroundColor: colors.white, borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  countNum: { fontSize: 56, fontWeight: '800', color: colors.navy },
  countLabel: { fontSize: 15, color: colors.text },
  section: { fontSize: 13, fontWeight: '700', color: colors.grey, marginTop: 8 },
  signOut: { color: colors.red, textAlign: 'center', marginTop: 18, fontWeight: '600' },
  ticket: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
});
