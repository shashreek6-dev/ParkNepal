import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/ui';
import { colors } from '../theme';

export default function HomeScreen({ onPick }: { onPick: (s: 'driver' | 'worker') => void }) {
  return (
    <View style={s.wrap}>
      <Text style={s.title}>ParkNepal</Text>
      <Text style={s.sub}>Find parking. Know if it is free or paid. See what is available.</Text>
      <View style={{ gap: 14, marginTop: 32 }}>
        <Button label="I am a driver: find parking" onPress={() => onPick('driver')} />
        <Button label="I am parking staff" kind="outline" onPress={() => onPick('worker')} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', padding: 28 },
  title: { fontSize: 38, fontWeight: '800', color: colors.navy },
  sub: { fontSize: 16, color: colors.grey, marginTop: 8, lineHeight: 22 },
});
