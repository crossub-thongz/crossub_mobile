import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { shell } from '@/src/theme';

export function FilterSheet({
  visible,
  title = 'Filters',
  subtitle,
  onClose,
  onReset,
  children,
}: {
  visible: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onReset?: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close filters" />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          <View style={styles.footer}>
            {onReset ? (
              <Pressable onPress={onReset} style={styles.secondary}>
                <Text style={styles.secondaryText}>Reset</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={onClose} style={styles.primary}>
              <Text style={styles.primaryText}>Show results</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.options}>{children}</View>
    </View>
  );
}

export function FilterOption({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.option, active && styles.optionOn]}>
      <Text style={[styles.optionText, active && styles.optionTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,35,28,0.33)' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: shell.white,
    borderTopLeftRadius: 21,
    borderTopRightRadius: 21,
    paddingHorizontal: 18,
    paddingTop: 17,
    paddingBottom: 21,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 9,
    backgroundColor: '#d4ddd8',
    alignSelf: 'center',
    marginBottom: 15,
  },
  title: { color: shell.ink, fontSize: 17, fontWeight: '700' },
  sub: { color: shell.muted, fontSize: 11, marginTop: 4 },
  scroll: { marginTop: 4, maxHeight: 420 },
  section: { borderTopWidth: 1, borderTopColor: shell.line, paddingVertical: 12 },
  sectionTitle: {
    color: shell.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 9,
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: {
    borderWidth: 1,
    borderColor: shell.line,
    backgroundColor: shell.white,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  optionOn: { backgroundColor: shell.greenSoft, borderColor: '#bee6d5' },
  optionText: { color: '#4c5b54', fontSize: 10, fontWeight: '600' },
  optionTextOn: { color: shell.greenDark, fontWeight: '800' },
  footer: { flexDirection: 'row', gap: 8, marginTop: 10 },
  secondary: {
    borderWidth: 1,
    borderColor: '#dce5e0',
    backgroundColor: shell.white,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { color: '#33423c', fontSize: 12, fontWeight: '700' },
  primary: {
    flex: 1,
    backgroundColor: shell.green,
    borderRadius: 9,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
