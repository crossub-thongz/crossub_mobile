import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, shell } from '@/src/theme';

export function EmptyState({
  icon,
  title,
  description,
  tone = 'dark',
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  tone?: 'dark' | 'light';
}) {
  const light = tone === 'light';
  return (
    <View style={[styles.box, light && styles.boxLight]}>
      {icon ? (
        <View style={[styles.iconWrap, light && styles.iconWrapLight]}>
          <Ionicons name={icon} size={24} color={light ? shell.greenDark : colors.muted} />
        </View>
      ) : null}
      <Text style={[styles.title, light && styles.titleLight]}>{title}</Text>
      <Text style={[styles.description, light && styles.descriptionLight]}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(28,35,38,0.8)',
    backgroundColor: 'rgba(17,22,23,0.5)',
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { color: colors.text, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  description: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
    maxWidth: 280,
  },
  boxLight: {
    borderColor: shell.line,
    backgroundColor: shell.white,
  },
  iconWrapLight: { backgroundColor: shell.greenSoft },
  titleLight: { color: shell.ink },
  descriptionLight: { color: shell.muted },
});
