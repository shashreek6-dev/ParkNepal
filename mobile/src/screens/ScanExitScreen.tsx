import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { checkExit, confirmExit, ExitCheck } from '../worker/tickets';
import { formatDuration } from '../lib/fees';
import { Creds } from '../types';
import { colors } from '../theme';
import { Button } from '../components/ui';

/** Exit flow: scan -> verify offline -> show duration + fee -> worker confirms -> exit saved to the local log. */
export default function ScanExitScreen({ creds, onClose }: { creds: Creds; onClose: () => void }) {
  const [perm, requestPerm] = useCameraPermissions();
  const [result, setResult] = useState<ExitCheck | null>(null);
  const locked = useRef(false);   // the camera fires many times per second; handle only the first scan

  const onScan = async (data: string) => {
    if (locked.current) return;
    locked.current = true;
    setResult(await checkExit(creds, data));
  };
  const reset = () => { locked.current = false; setResult(null); };

  if (!perm) return <View style={s.center} />;
  if (!perm.granted) {
    return (
      <View style={s.center}>
        <Text style={s.msg}>The camera is needed to scan tickets.</Text>
        <Button label="Allow camera" onPress={requestPerm} />
        <Button label="Cancel" kind="outline" onPress={onClose} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {!result && (
        <>
          <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => onScan(data)} />
          <View style={s.bar}><Button label="Cancel" kind="outline" onPress={onClose} /></View>
        </>
      )}
      {result && (
        <View style={s.center}>
          {result.ok ? (
            <>
              <Text style={s.big}>Rs {result.fee}</Text>
              <Text style={s.msg}>{result.ticket.vehicleType} · parked {formatDuration(result.minutes)}</Text>
              <Text style={s.small}>Ticket {result.ticket.ticketId}</Text>
              <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 20 }}>
                <Button label="Confirm exit" onPress={async () => { await confirmExit(result); onClose(); }} />
                <Button label="Cancel" kind="outline" onPress={reset} />
              </View>
            </>
          ) : (
            <>
              <Text style={[s.big, { color: colors.red }]}>Not valid</Text>
              <Text style={s.msg}>{result.reason}</Text>
              <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 20 }}>
                <Button label="Scan again" onPress={reset} />
                <Button label="Close" kind="outline" onPress={onClose} />
              </View>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  bar: { padding: 16, backgroundColor: colors.bg },
  big: { fontSize: 48, fontWeight: '800', color: colors.navy },
  msg: { fontSize: 16, color: colors.text, textAlign: 'center' },
  small: { fontSize: 12, color: colors.grey },
});
