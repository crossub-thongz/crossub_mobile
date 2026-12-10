import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  type TextInputInstance,
  View,
  type DimensionValue,
} from 'react-native';

import { AppTextInput } from '@/src/ui/app-text-input';

import {
  mapTile,
  reverseGeocodeLabel,
  searchPlaces,
  type GeocodeHit,
  type PoolOrigin,
  type PoolRadiusKm,
  type PoolSort,
  POOL_RADIUS_OPTIONS,
  POOL_SORT_LABEL,
} from '@/src/lib/pool-location';
import { promptMapSearch } from '@/src/lib/open-map';
import type { GeoPoint } from '@/src/lib/travel';

const palette = {
  line: '#e4eae7',
  white: '#ffffff',
  surface: '#f8faf9',
  ink: '#17211e',
  muted: '#71807a',
  greenDark: '#087e63',
  greenSoft: '#e7f7f1',
} as const;

export {
  POOL_RADIUS_OPTIONS,
  POOL_SORT_LABEL,
  type PoolRadiusKm,
  type PoolSort,
} from '@/src/lib/pool-location';

export function PoolLocationBar({
  origin,
  gps,
  radiusKm,
  sort,
  onOriginChange,
  onRadiusChange,
  onSortChange,
}: {
  origin: PoolOrigin | null;
  gps: GeoPoint | null;
  radiusKm: PoolRadiusKm;
  sort: PoolSort;
  onOriginChange: (origin: PoolOrigin) => void;
  onRadiusChange: (radiusKm: PoolRadiusKm) => void;
  onSortChange: (sort: PoolSort) => void;
}) {
  const searchRef = useRef<TextInputInstance>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [searching, setSearching] = useState(false);
  const tile = mapTile(origin ?? gps);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const handle = setTimeout(() => {
      setSearching(true);
      void searchPlaces(q)
        .then((next) => setHits(next))
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    if (!gps || origin?.source === 'custom') return;
    if (origin?.label && origin.label !== 'Current location') return;
    let cancelled = false;
    void reverseGeocodeLabel(gps).then((label) => {
      if (cancelled || !label) return;
      onOriginChange({
        latitude: gps.latitude,
        longitude: gps.longitude,
        label,
        source: 'gps',
      });
    });
    return () => {
      cancelled = true;
    };
    // Reverse-geocode when GPS first arrives, not on every origin label write.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gps?.latitude, gps?.longitude]);

  const applyGps = () => {
    if (!gps) return;
    onOriginChange({
      latitude: gps.latitude,
      longitude: gps.longitude,
      label: origin?.source === 'gps' ? origin.label : 'Current location',
      source: 'gps',
    });
    setQuery('');
    setHits([]);
  };

  const applyHit = (hit: GeocodeHit) => {
    onOriginChange({
      latitude: hit.latitude,
      longitude: hit.longitude,
      label: hit.label,
      source: 'custom',
    });
    setQuery('');
    setHits([]);
  };

  const openMaps = () => {
    promptMapSearch(origin ?? gps);
  };

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.copy}>
          <View style={styles.kickerRow}>
            <Ionicons name="location" size={14} color={palette.greenDark} />
            <Text style={styles.kicker}>Current location</Text>
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {origin?.label ?? (gps ? 'Current location' : 'Set a location')}
          </Text>
          <Text style={styles.hint}>
            {origin?.source === 'custom'
              ? 'Using the area you set'
              : 'Using your current location'}{' '}
            <Text style={styles.change} onPress={() => searchRef.current?.focus()}>
              Change
            </Text>
          </Text>
        </View>
        <Pressable onPress={openMaps} style={styles.map}>
          {tile.url ? (
            <Image
              source={{ uri: tile.url, headers: tile.headers }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          ) : null}
          {origin || gps ? (
            <View
              style={[
                styles.marker,
                {
                  left: tile.markerLeft as DimensionValue,
                  top: tile.markerTop as DimensionValue,
                },
              ]}
            />
          ) : (
            <Ionicons name="map-outline" size={22} color={palette.muted} />
          )}
          <View style={styles.mapBadge}>
            <Text style={styles.mapBadgeText}>View on map</Text>
          </View>
        </Pressable>
      </View>

      <View style={styles.block}>
        {gps && origin?.source === 'custom' ? (
          <Pressable onPress={applyGps} style={styles.gpsBtn}>
            <Ionicons name="navigate-outline" size={14} color={palette.greenDark} />
            <Text style={styles.gpsText}>Use my current location</Text>
          </Pressable>
        ) : null}

        <Text style={styles.meta}>Show jobs within</Text>
        <View style={styles.chips}>
          {POOL_RADIUS_OPTIONS.map((km) => (
            <Pressable
              key={km}
              onPress={() => onRadiusChange(km)}
              style={[styles.chip, radiusKm === km && styles.chipOn]}
            >
              <Text style={[styles.chipText, radiusKm === km && styles.chipTextOn]}>{km} km</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => onRadiusChange(null)}
            style={[styles.chip, radiusKm == null && styles.chipOn]}
          >
            <Text style={[styles.chipText, radiusKm == null && styles.chipTextOn]}>Any</Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={palette.muted} style={styles.searchIcon} />
          <AppTextInput
            ref={searchRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Search another area, suburb, postcode or address"
            placeholderTextColor={palette.muted}
            style={styles.search}
            autoCorrect={false}
            autoCapitalize="none"
          />
        </View>
        {searching ? <Text style={styles.meta}>Searching?</Text> : null}
        {hits.length > 0 ? (
          <View style={styles.hits}>
            {hits.map((hit) => (
              <Pressable
                key={`${hit.latitude},${hit.longitude},${hit.label}`}
                onPress={() => applyHit(hit)}
                style={styles.hit}
              >
                <Text style={styles.hitText}>{hit.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.sortRow}>
          <Text style={styles.meta}>Sort</Text>
          {(Object.keys(POOL_SORT_LABEL) as PoolSort[]).map((value) => (
            <Pressable
              key={value}
              onPress={() => onSortChange(value)}
              style={[styles.chip, sort === value && styles.chipOn]}
            >
              <Text style={[styles.chipText, sort === value && styles.chipTextOn]}>
                {POOL_SORT_LABEL[value]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.white,
    borderRadius: 16,
    overflow: 'hidden',
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 12 },
  copy: { flex: 1, minWidth: 0 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kicker: { color: palette.muted, fontSize: 11 },
  label: { color: palette.ink, fontSize: 18, fontWeight: '600', marginTop: 2 },
  hint: { color: palette.muted, fontSize: 11, marginTop: 4 },
  change: { color: palette.greenDark, fontWeight: '700' },
  map: {
    width: 116,
    height: 88,
    borderRadius: 10,
    backgroundColor: palette.surface,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  marker: {
    position: 'absolute',
    width: 12,
    height: 12,
    marginLeft: -6,
    marginTop: -6,
    borderRadius: 6,
    backgroundColor: palette.greenDark,
    borderWidth: 2,
    borderColor: 'rgba(0,212,164,0.8)',
  },
  mapBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  mapBadgeText: { color: '#fff', fontSize: 9, fontWeight: '500' },
  block: { paddingHorizontal: 12, paddingBottom: 12, gap: 8 },
  gpsBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gpsText: { color: palette.greenDark, fontSize: 12, fontWeight: '600' },
  meta: { color: palette.muted, fontSize: 11 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: palette.white,
  },
  chipOn: { backgroundColor: palette.greenSoft, borderColor: '#bee6d5' },
  chipText: { color: '#4c5b54', fontSize: 11, fontWeight: '700' },
  chipTextOn: { color: palette.greenDark },
  searchWrap: { position: 'relative', justifyContent: 'center' },
  searchIcon: { position: 'absolute', left: 12, zIndex: 1 },
  search: {
    height: 44,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: '#f7f9f8',
    borderRadius: 12,
    paddingLeft: 36,
    paddingRight: 12,
    color: palette.ink,
    fontSize: 14,
  },
  hits: { gap: 4 },
  hit: {
    borderRadius: 8,
    backgroundColor: palette.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  hitText: { color: palette.ink, fontSize: 13 },
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
});
