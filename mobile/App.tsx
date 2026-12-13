import 'react-native-get-random-values';   // MUST be first: gives the crypto library secure randomness
import React, { useState } from 'react';
import { Platform, StatusBar as RNStatusBar, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import DriverScreen from './src/screens/DriverScreen';
import WorkerGate from './src/screens/WorkerGate';
import { colors } from './src/theme';

type Screen = 'home' | 'driver' | 'worker';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const top = Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 54;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: top }}>
      <StatusBar style="dark" />
      {screen === 'home' && <HomeScreen onPick={setScreen} />}
      {screen === 'driver' && <DriverScreen onBack={() => setScreen('home')} />}
      {screen === 'worker' && <WorkerGate onBack={() => setScreen('home')} />}
    </View>
  );
}
