import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

export function Button({ label, onPress, kind = 'primary', disabled }: {
  label: string; onPress: () => void; kind?: 'primary' | 'outline' | 'danger'; disabled?: boolean;
}) {
  const bg = kind === 'primary' ? colors.navy : kind === 'danger' ? colors.red : colors.white;
  const fg = kind === 'outline' ? colors.navy : colors.white;
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={[s.btn, { backgroundColor: bg, borderColor: kind === 'outline' ? colors.navy : bg, opacity: disabled ? 0.5 : 1 }]}>
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ text, bg, fg }: { text: string; bg: string; fg: string }) {
  return <Text style={[s.pill, { backgroundColor: bg, color: fg }]}>{text}</Text>;
}

const s = StyleSheet.create({
  btn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', borderWidth: 1.5 },
  btnText: { fontSize: 16, fontWeight: '600' },
  pill: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, fontSize: 12, fontWeight: '700', overflow: 'hidden' },
});
