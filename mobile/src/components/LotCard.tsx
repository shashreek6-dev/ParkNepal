import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LotView } from '../types';
import { colors } from '../theme';
import { availabilityText, feeText, sourceText } from '../lib/format';
import { Pill } from './ui';

export const feeColor = (l: LotView) => (l.feeLabel === 'FREE' ? colors.green : l.feeLabel === 'PAID' ? colors.red : colors.amber);

export default function LotCard({ lot, onPress }: { lot: LotView; onPress: () => void }) {
  const avail = availabilityText(lot);
  const live = lot.availability === 'LIVE';
  return (
    <Pressable onPress={onPress} style={s.card}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.name} numberOfLines={1}>{lot.name}</Text>
        <Text style={s.meta}>
          {lot.distanceMeters != null ? `${Math.round(lot.distanceMeters)} m · ` : ''}{lot.category.toLowerCase()}
        </Text>
        {avail && <Text style={[s.avail, { color: live ? colors.green : colors.amber }]}>{avail}</Text>}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        <Pill text={feeText(lot)} bg={feeColor(lot)} fg={colors.white} />
        <Text style={[s.src, { color: lot.verification === 'VERIFIED' ? colors.green : colors.grey }]}>{sourceText(lot)}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.grey },
  avail: { fontSize: 12, fontWeight: '600' },
  src: { fontSize: 11, fontWeight: '500' },
});
