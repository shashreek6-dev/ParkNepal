import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { getCreds } from '../lib/credentials';
import { Creds } from '../types';
import WorkerSetupScreen from './WorkerSetupScreen';
import WorkerHomeScreen from './WorkerHomeScreen';

/** Shows the setup form until this phone has been paired with a lot, then the worker home. */
export default function WorkerGate({ onBack }: { onBack: () => void }) {
  const [creds, setCreds] = useState<Creds | null | undefined>(undefined);
  useEffect(() => { getCreds().then(setCreds); }, []);
  if (creds === undefined) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  return creds
    ? <WorkerHomeScreen creds={creds} onBack={onBack} onSignOut={() => setCreds(null)} />
    : <WorkerSetupScreen onBack={onBack} onDone={() => getCreds().then(setCreds)} />;
}
