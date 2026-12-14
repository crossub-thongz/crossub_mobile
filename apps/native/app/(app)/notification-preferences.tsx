import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';

import { pushAlertsEnabled, setPushAlertsEnabled } from '@/src/push/register-push';
import { shell } from '@/src/theme';
import { AppHeader } from '@/src/ui/app-header';

export default function NotificationPreferencesScreen() {
  const [enabled, setEnabled] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void pushAlertsEnabled().then((value) => {
      setEnabled(value);
      setReady(true);
    });
  }, []);

  return (
    <View style={styles.safe}>
      <AppHeader title="Notification preferences" backHref="/more" tone="light" />
      <View style={styles.inner}>
        <Text style={styles.title}>Notification preferences</Text>
        <Text style={styles.sub}>Choose what this phone receives. The bell still opens messages you have already been sent.</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Push notifications</Text>
            <Text style={styles.rowSub}>Job updates and report decisions</Text>
          </View>
          {ready ? (
            <Switch
              value={enabled}
              disabled={saving}
              trackColor={{ false: shell.line, true: shell.green }}
              thumbColor={shell.white}
              onValueChange={(next) => {
                setEnabled(next);
                setSaving(true);
                void setPushAlertsEnabled(next)
                  .catch(() => setEnabled(!next))
                  .finally(() => setSaving(false));
              }}
            />
          ) : (
            <ActivityIndicator color={shell.green} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shell.white },
  inner: { paddingHorizontal: 18, paddingTop: 18 },
  title: { color: shell.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  sub: { color: shell.muted, fontSize: 14, marginTop: 6, lineHeight: 20 },
  row: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: shell.line,
    borderRadius: 14,
    padding: 14,
  },
  rowTitle: { color: shell.ink, fontSize: 15, fontWeight: '700' },
  rowSub: { color: shell.muted, fontSize: 13, marginTop: 3 },
});
