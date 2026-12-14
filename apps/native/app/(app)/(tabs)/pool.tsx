import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PoolJobCard } from '@/src/inspections/pool-job-card';
import { POOL_SORT_LABEL, PoolLocationBar } from '@/src/inspections/pool-location-bar';
import { AppTextInput } from '@/src/ui/app-text-input';
import { FilterOption, FilterSection, FilterSheet } from '@/src/ui/filter-sheet';
import { useAccount } from '@/src/account/account-context';
import { useSelfManagedRedirect } from '@/src/account/use-self-managed-redirect';
import { setPoolScreenFocused, useInspections } from '@/src/inspections/inspections-context';
import {
  CORE_INSPECTION_TYPES,
  INSPECTION_PAY_LABEL,
  INSPECTION_TYPE_LABEL,
  type CoreInspectionType,
} from '@/src/constants/inspection';
import {
  DEFAULT_POOL_PREFS,
  liveOrigin,
  loadPoolLocationPrefs,
  savePoolLocationPrefs,
  type PoolLocationPrefs,
} from '@/src/lib/pool-location';
import { jobDetail, openBatchPath } from '@/src/lib/routes';
import { inspectorLevelAllows } from '@/src/lib/inspector-access-level';
import { computeTravelEstimate, jobDestination } from '@/src/lib/travel';
import { inspectionTypeTone, shell } from '@/src/theme';
import { ShellBar } from '@/src/ui/app-header';
import { EmptyState } from '@/src/ui/empty-state';

type PoolFilter = 'all' | CoreInspectionType;

export default function PoolScreen() {
  const router = useRouter();
  const blocked = useSelfManagedRedirect();
  const { accessLevel } = useAccount();
  const {
    pool,
    loading,
    refreshing,
    error,
    claimingId,
    receivingJobs,
    toggleReceivingJobs,
    deviceLocation,
    refresh,
    claim,
  } = useInspections();
  const [typeFilter, setTypeFilter] = useState<PoolFilter>('all');
  const [jobQuery, setJobQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [prefs, setPrefs] = useState<PoolLocationPrefs>(DEFAULT_POOL_PREFS);
  const [prefsReady, setPrefsReady] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const origin = useMemo(
    () => liveOrigin(prefs.origin, deviceLocation),
    [deviceLocation, prefs.origin],
  );
  const radiusKm = prefs.radiusKm;
  const sort = prefs.sort;

  useEffect(() => {
    void loadPoolLocationPrefs().then((next) => {
      setPrefs(next);
      setPrefsReady(true);
    });
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    void savePoolLocationPrefs({ ...prefs, origin });
  }, [origin, prefs, prefsReady]);

  const counts = useMemo(
    () =>
      CORE_INSPECTION_TYPES.reduce(
        (acc, type) => {
          acc[type] = pool.filter((job) => job.type === type).length;
          return acc;
        },
        {} as Record<CoreInspectionType, number>,
      ),
    [pool],
  );

  const rows = useMemo(() => {
    const typed = typeFilter === 'all' ? pool : pool.filter((job) => job.type === typeFilter);
    const withDistance = typed.map((job) => {
      const travel = computeTravelEstimate(origin, jobDestination(job));
      return { job, distanceKm: travel?.distanceKm ?? Number.POSITIVE_INFINITY };
    });
    const inRadius =
      origin == null || radiusKm == null
        ? withDistance
        : withDistance.filter((row) => row.distanceKm <= radiusKm);
    inRadius.sort((a, b) => {
      if (sort === 'soonest') {
        return (
          new Date(a.job.scheduledTime).getTime() - new Date(b.job.scheduledTime).getTime()
        );
      }
      if (sort === 'newest') {
        const createdA = a.job.createdAt ?? a.job.scheduledTime;
        const createdB = b.job.createdAt ?? b.job.scheduledTime;
        return new Date(createdB).getTime() - new Date(createdA).getTime();
      }
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return (
        new Date(a.job.scheduledTime).getTime() - new Date(b.job.scheduledTime).getTime()
      );
    });
    return inRadius.map((row) => row.job);
  }, [origin, pool, radiusKm, sort, typeFilter]);

  const visible = useMemo(() => {
    const q = jobQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((job) =>
      `${job.propertyAddress} ${job.suburb ?? ''}`.toLowerCase().includes(q),
    );
  }, [jobQuery, rows]);

  const filterCount =
    (typeFilter === 'all' ? 0 : 1) +
    (radiusKm === DEFAULT_POOL_PREFS.radiusKm ? 0 : 1) +
    (sort === DEFAULT_POOL_PREFS.sort ? 0 : 1);

  const resetFilters = () => {
    setTypeFilter('all');
    setPrefs((prev) => ({
      ...prev,
      radiusKm: DEFAULT_POOL_PREFS.radiusKm,
      sort: DEFAULT_POOL_PREFS.sort,
    }));
  };

  const radiusLabel = radiusKm == null ? 'any distance' : `${radiusKm}km`;
  const tags: { id: PoolFilter; label: string; count: number }[] = [
    { id: 'all', label: 'ALL', count: pool.length },
    ...CORE_INSPECTION_TYPES.map((type) => ({
      id: type,
      label: INSPECTION_TYPE_LABEL[type],
      count: counts[type],
    })),
  ];

  useFocusEffect(
    useCallback(() => {
      setPoolScreenFocused(true);
      return () => setPoolScreenFocused(false);
    }, []),
  );

  const openJob = useCallback(
    (id: string) => {
      router.push(jobDetail(id));
    },
    [router],
  );

  const onAccept = useCallback(
    async (id: string) => {
      if (!receivingJobs) return;
      setClaimError(null);
      try {
        const job = await claim(id);
        if (job.awaitingAgentPayment) {
          Alert.alert(
            'Job accepted',
            'Waiting for the agency to pay before you can start.',
          );
          router.push(jobDetail(job.id));
          return;
        }
        Alert.alert('Job accepted', 'This job is now on My Inspections.', [
          { text: 'Stay here' },
          { text: 'Open job', onPress: () => router.push(jobDetail(job.id)) },
        ]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not accept this job.';
        setClaimError(message);
        Alert.alert('Could not accept', message);
      }
    },
    [receivingJobs, claim, router],
  );

  let empty: ReactNode = null;
  if (!receivingJobs) {
    empty = (
      <EmptyState tone="light"
        icon="briefcase-outline"
        title="You're on break"
        description="Tap the red bubble in the header to start receiving open inspection jobs from the pool."
      />
    );
  } else if (error || claimError) {
    empty = (
      <EmptyState tone="light"
        icon="briefcase-outline"
        title="Could not load the pool"
        description={claimError || error || 'Try again in a moment.'}
      />
    );
  } else if (loading && pool.length === 0) {
    empty = (
      <EmptyState tone="light"
        icon="briefcase-outline"
        title="Loading jobs…"
        description="Fetching the latest pool listings."
      />
    );
  } else if (pool.length === 0) {
    empty = (
      <EmptyState tone="light"
        icon="briefcase-outline"
        title="No jobs available"
        description="Check back later — new jobs are posted throughout the day."
      />
    );
  } else if (rows.length > 0 && visible.length === 0) {
    empty = (
      <EmptyState
        tone="light"
        icon="search-outline"
        title="No matching jobs"
        description="Try another suburb or postcode."
      />
    );
  } else if (rows.length === 0) {
    empty = (
      <EmptyState tone="light"
        icon="briefcase-outline"
        title={
          typeFilter === 'all'
            ? 'No jobs in this area'
            : `No ${INSPECTION_TYPE_LABEL[typeFilter]} jobs`
        }
        description={`Nothing within ${radiusLabel}. Widen the radius or set another location.`}
      />
    );
  }

  if (blocked) return null;

  return (
    <View style={styles.safe}>
      <ShellBar />
      <FlatList
        data={receivingJobs ? visible : []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void refresh();
            }}
            tintColor={shell.green}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.screenHead}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.screenTitle}>Task Pool</Text>
                <Text style={styles.screenSub}>Available inspection jobs</Text>
              </View>
              <Pressable
                onPress={toggleReceivingJobs}
                style={[styles.receiving, receivingJobs ? styles.receivingOn : styles.receivingOff]}
              >
                <Text style={[styles.receivingText, receivingJobs ? styles.receivingTextOn : styles.receivingTextOff]}>
                  {receivingJobs ? '● RECEIVING' : '● ON BREAK'}
                </Text>
              </Pressable>
            </View>
            <View style={styles.areaCard}>
              <Text style={styles.areaKicker}>SEARCH AREA</Text>
              <View style={styles.areaRow}>
                <Text style={styles.areaLabel} numberOfLines={1}>
                  {origin?.label ?? (deviceLocation ? 'Current location' : 'Set a location')}
                </Text>
                <Pressable onPress={() => setFiltersOpen(true)}>
                  <Text style={styles.textButton}>Change</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.searchLine}>
              <View style={styles.search}>
                <Text style={styles.searchGlyph}>⌕</Text>
                <AppTextInput
                  value={jobQuery}
                  onChangeText={setJobQuery}
                  placeholder="Search suburb or postcode"
                  placeholderTextColor="#82908a"
                  style={styles.searchInput}
                  autoCorrect={false}
                  autoCapitalize="words"
                />
              </View>
              <Pressable onPress={() => setFiltersOpen(true)} style={styles.filterBtn}>
                <Text style={styles.filterText}>☷ Filters</Text>
                {filterCount > 0 ? (
                  <View style={styles.filterCount}>
                    <Text style={styles.filterCountText}>{filterCount}</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
            <View style={styles.typeRow}>
              {CORE_INSPECTION_TYPES.map((type) => {
                const tone = inspectionTypeTone[type];
                const selected = typeFilter === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => setTypeFilter(selected ? 'all' : type)}
                    style={[
                      styles.typeChip,
                      {
                        borderColor: tone.text,
                        backgroundColor: selected ? tone.bg : shell.white,
                      },
                    ]}
                  >
                    <Text style={[styles.typeChipText, { color: tone.text }]}>
                      {INSPECTION_PAY_LABEL[type]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {filterCount > 0 ? (
              <View style={styles.appliedRow}>
                <View style={styles.applied}>
                  <Text style={styles.appliedText}>Filters applied</Text>
                </View>
                <Pressable onPress={resetFilters}>
                  <Text style={styles.textButton}>Clear</Text>
                </Pressable>
              </View>
            ) : null}
            {receivingJobs ? (
              <View style={styles.metaRow}>
                <Text style={styles.metaText}>
                  {visible.length} job{visible.length === 1 ? '' : 's'} available within {radiusLabel}
                </Text>
                <Pressable onPress={() => setFiltersOpen(true)}>
                  <Text style={styles.textButton}>Sort: {POOL_SORT_LABEL[sort]} ⌄</Text>
                </Pressable>
              </View>
            ) : null}
            {inspectorLevelAllows(accessLevel, 'open') ? (
              <Pressable onPress={() => router.push(openBatchPath)} style={styles.openBatch}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.openTitle}>SATURDAY OPEN ROUTE</Text>
                  <Text style={styles.openSub}>Choose a set of nearby open homes</Text>
                </View>
                <Text style={styles.chev}>›</Text>
              </Pressable>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading && pool.length === 0 && receivingJobs ? (
            <ActivityIndicator color={shell.green} style={{ marginTop: 24 }} />
          ) : (
            empty ?? undefined
          )
        }
        renderItem={({ item }) => (
          <PoolJobCard
            job={item}
            origin={origin}
            busy={claimingId === item.id}
            receiving={receivingJobs}
            onAccept={onAccept}
            onDetails={openJob}
          />
        )}
      />
      <FilterSheet
        visible={filtersOpen}
        subtitle="Refine available jobs"
        onClose={() => setFiltersOpen(false)}
        onReset={resetFilters}
      >
        <FilterSection title="Inspection type">
          {tags.map((tag) => (
            <FilterOption
              key={tag.id}
              label={tag.id === 'all' ? 'All' : INSPECTION_PAY_LABEL[tag.id]}
              active={typeFilter === tag.id}
              tone={tag.id === 'all' ? undefined : inspectionTypeTone[tag.id]}
              onPress={() => setTypeFilter(tag.id)}
            />
          ))}
        </FilterSection>
        <View style={{ paddingTop: 8 }}>
          <PoolLocationBar
            origin={origin}
            gps={deviceLocation}
            radiusKm={radiusKm}
            sort={sort}
            onOriginChange={(next) => setPrefs((prev) => ({ ...prev, origin: next }))}
            onRadiusChange={(next) => setPrefs((prev) => ({ ...prev, radiusKm: next }))}
            onSortChange={(next) => setPrefs((prev) => ({ ...prev, sort: next }))}
          />
        </View>
      </FilterSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shell.white },
  list: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24 },
  header: { paddingBottom: 4 },
  screenHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 15,
  },
  screenTitle: { color: shell.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  screenSub: { color: shell.muted, fontSize: 14, marginTop: 6 },
  receiving: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 6 },
  receivingOn: { backgroundColor: shell.greenSoft },
  receivingOff: { backgroundColor: shell.redSoft },
  receivingText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  receivingTextOn: { color: shell.greenDark },
  receivingTextOff: { color: shell.red },
  areaCard: {
    backgroundColor: shell.white,
    borderWidth: 1,
    borderColor: shell.line,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  areaKicker: { color: shell.muted, fontSize: 12, letterSpacing: 0.6 },
  areaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  areaLabel: { flex: 1, color: shell.ink, fontSize: 15, fontWeight: '700' },
  textButton: { color: shell.greenDark, fontSize: 14, fontWeight: '700' },
  searchLine: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  search: {
    flex: 1,
    height: 39,
    borderRadius: 10,
    backgroundColor: '#f7f9f8',
    borderWidth: 1,
    borderColor: shell.line,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 6,
  },
  searchGlyph: { color: '#82908a', fontSize: 14 },
  searchInput: { flex: 1, color: shell.ink, fontSize: 15, paddingVertical: 0 },
  filterBtn: {
    height: 39,
    borderWidth: 1,
    borderColor: shell.line,
    backgroundColor: shell.white,
    borderRadius: 10,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  filterText: { color: '#34443d', fontSize: 14, fontWeight: '700' },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  typeChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  typeChipText: { fontSize: 13, fontWeight: '800' },
  filterCount: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: shell.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: { color: shell.greenDark, fontSize: 9, fontWeight: '800' },
  appliedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  applied: { backgroundColor: '#eff7f3', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 5 },
  appliedText: { color: '#386655', fontSize: 13, fontWeight: '700' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  metaText: { flex: 1, color: shell.muted, fontSize: 13 },
  openBatch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#d5ebe0',
    backgroundColor: '#f0f8f4',
    borderRadius: 13,
    padding: 12,
    marginBottom: 9,
  },
  openTitle: { color: shell.greenDark, fontSize: 13, fontWeight: '800', letterSpacing: 0.4 },
  openSub: { color: shell.muted, fontSize: 13, marginTop: 4 },
  chev: { color: '#98a39e', fontSize: 18 },
});
