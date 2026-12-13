import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { getNearby, postReport } from '../api/client';
import { getReporterId } from '../lib/credentials';
import { availabilityText, feeText, sourceText } from '../lib/format';
import { DEFAULT_CENTER, POLL_MS } from '../config';
import { LotView } from '../types';
import { colors } from '../theme';
import { Button } from '../components/ui';
import LotCard from '../components/LotCard';
import LotMap from '../components/LotMap';

type Filter = 'ALL' | 'FREE' | 'PAID';

export default function DriverScreen({ onBack }: { onBack: () => void }) {
  const [lots, setLots] = useState<LotView[]>([]);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [mode, setMode] = useState<'LIST' | 'MAP'>('LIST');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // "Near me": use GPS if allowed, otherwise stay on the default centre (Kathmandu).
  useEffect(() => {
    (async () => {
      try {
        const p = await Location.requestForegroundPermissionsAsync();
        if (p.granted) {
          const pos = await Location.getCurrentPositionAsync({});
          setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        }
      } catch { /* keep default */ }
    })();
  }, []);

  const load = useCallback(async () => {
    try { setLots(await getNearby(center.lat, center.lng)); setError(null); }
    catch { setError('Cannot reach the server. Showing the last data received.'); }
    finally { setLoading(false); }
  }, [center]);

  // Polling keeps the "live / last updated X min ago" labels fresh. (Server-Sent Events can replace this later.)
  useEffect(() => { load(); const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);

  const shown = lots.filter((l) => filter === 'ALL' || l.feeLabel === filter);
  const selected = selectedId != null ? lots.find((l) => l.id === selectedId) ?? null : null;

  const report = async (lot: LotView, label: 'FREE' | 'PAID') => {
    try {
      await postReport(lot.id, await getReporterId(), label);
      Alert.alert('Thank you', 'Your report was added.');
      load();
    } catch (e) {
      Alert.alert('Could not send', String(e).includes('429') ? 'You already reported this spot today.' : 'Please check your connection.');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={s.header}>
        <Pressable onPress={onBack}><Text style={s.back}>‹ Back</Text></Pressable>
        <Text style={s.title}>Nearby parking</Text>
      </View>
      <View style={s.row}>
        {(['ALL', 'FREE', 'PAID'] as Filter[]).map((f) => (
          <Pressable key={f} onPress={() => setFilter(f)} style={[s.chip, filter === f && s.chipOn]}>
            <Text style={[s.chipText, filter === f && { color: colors.white }]}>{f === 'ALL' ? 'All' : f === 'FREE' ? 'Free' : 'Paid'}</Text>
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setMode(mode === 'LIST' ? 'MAP' : 'LIST')} style={s.chip}>
          <Text style={s.chipText}>{mode === 'LIST' ? 'Map' : 'List'}</Text>
        </Pressable>
      </View>
      {error && <Text style={s.error}>{error}</Text>}
      {loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.navy} /> : mode === 'LIST' ? (
        <FlatList data={shown} keyExtractor={(l) => String(l.id)} contentContainerStyle={{ padding: 16, gap: 10 }}
          ListEmptyComponent={<Text style={s.empty}>No parking spots found nearby.</Text>}
          renderItem={({ item }) => <LotCard lot={item} onPress={() => setSelectedId(item.id)} />} />
      ) : (
        <View style={{ flex: 1 }}><LotMap lots={shown} center={center} onSelect={setSelectedId} /></View>
      )}
      <Text style={s.attr}>© OpenStreetMap contributors</Text>

      <Modal visible={!!selected} animationType="slide" transparent onRequestClose={() => setSelectedId(null)}>
        <View style={s.backdrop}>
          {selected && (
            <View style={s.sheet}>
              <Text style={s.sheetTitle}>{selected.name}</Text>
              <Text style={s.line}>{feeText(selected)} · {sourceText(selected)}</Text>
              <Text style={s.line}>{availabilityText(selected) ?? 'No staff on site: availability is not tracked here.'}</Text>
              <Text style={s.hint}>Is this wrong? Tell other drivers:</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}><Button label="It is free" kind="outline" onPress={() => report(selected, 'FREE')} /></View>
                <View style={{ flex: 1 }}><Button label="It is paid" kind="outline" onPress={() => report(selected, 'PAID')} /></View>
              </View>
              <Button label="Close" onPress={() => setSelectedId(null)} />
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 6 },
  back: { color: colors.navy, fontSize: 16, fontWeight: '600', marginBottom: 6 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  error: { color: colors.amber, paddingHorizontal: 16, fontSize: 12 },
  empty: { textAlign: 'center', color: colors.grey, marginTop: 40 },
  attr: { fontSize: 10, color: colors.grey, textAlign: 'center', paddingVertical: 4 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  line: { fontSize: 14, color: colors.text },
  hint: { fontSize: 12, color: colors.grey, marginTop: 4 },
});
