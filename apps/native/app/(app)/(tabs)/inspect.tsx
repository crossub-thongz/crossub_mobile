import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  CORE_INSPECTION_TYPES,
  INSPECTION_TYPE_LABEL,
  type CoreInspectionType,
} from '@/src/constants/inspection';
import { InspectJobRow } from '@/src/inspections/inspect-job-row';
import { useInspections } from '@/src/inspections/inspections-context';
import { jobDetail } from '@/src/lib/routes';
import type { InspectionJob } from '@/src/lib/types';
import { inspectionTypeTone, shell } from '@/src/theme';
import { ShellBar } from '@/src/ui/app-header';
import { AppTextInput } from '@/src/ui/app-text-input';
import { EmptyState } from '@/src/ui/empty-state';
import { FilterOption, FilterSection, FilterSheet } from '@/src/ui/filter-sheet';

type DateFilter = 'any' | 'today' | 'upcoming' | 'overdue';
type TypeFilter = 'all' | CoreInspectionType;

const DATE_OPTIONS: { id: DateFilter; label: string }[] = [
  { id: 'any', label: 'Any date' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
];

function readTab(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function InspectScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { todaysJobs, upcomingJobs, overdueJobs, completedJobs, loading, refreshing, error, refresh } =
    useInspections();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'Active' | 'Completed'>('Active');
  const [dateFilter, setDateFilter] = useState<DateFilter>('any');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const done = view === 'Completed';

  useEffect(() => {
    const raw = readTab(params.tab);
    if (raw === 'completed') {
      setView('Completed');
      return;
    }
    if (raw === 'today' || raw === 'upcoming' || raw === 'overdue') {
      setView('Active');
      setDateFilter(raw);
    }
  }, [params.tab]);

  const catalog = useMemo(() => {
    const seen = new Set<string>();
    const rows: { job: InspectionJob; bucket: Exclude<DateFilter, 'any'> }[] = [];
    const push = (jobs: InspectionJob[], bucket: Exclude<DateFilter, 'any'>) => {
      for (const job of jobs) {
        if (seen.has(job.id)) continue;
        seen.add(job.id);
        rows.push({ job, bucket });
      }
    };
    push(overdueJobs, 'overdue');
    push(todaysJobs, 'today');
    push(upcomingJobs, 'upcoming');
    return rows;
  }, [overdueJobs, todaysJobs, upcomingJobs]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (job: InspectionJob) => {
      if (typeFilter !== 'all' && job.type !== typeFilter) return false;
      if (!q) return true;
      return `${job.propertyAddress} ${job.suburb ?? ''}`.toLowerCase().includes(q);
    };
    if (done) return completedJobs.filter(matches);
    return catalog
      .filter(({ job, bucket }) => (dateFilter === 'any' || bucket === dateFilter) && matches(job))
      .map((row) => row.job);
  }, [catalog, completedJobs, dateFilter, done, query, typeFilter]);

  const filterCount = (done || dateFilter === 'any' ? 0 : 1) + (typeFilter === 'all' ? 0 : 1);
  const goJob = useCallback((id: string) => router.push(jobDetail(id) as never), [router]);
  const goHref = useCallback((href: string) => router.push(href as never), [router]);

  return (
    <View style={styles.safe}>
      <ShellBar />
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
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
          <View>
            <View style={styles.screenHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Inspections</Text>
                <Text style={styles.sub}>Assigned and accepted work</Text>
              </View>
              <Pressable
                onPress={() => setFiltersOpen(true)}
                style={styles.iconButton}
                accessibilityLabel="Filter inspections"
              >
                <Text style={styles.iconGlyph}>☷</Text>
              </Pressable>
            </View>
            <View style={styles.segment}>
              <Pressable
                onPress={() => setView('Active')}
                style={[styles.segmentBtn, !done && styles.segmentOn]}
              >
                <Text style={[styles.segmentText, !done && styles.segmentTextOn]}>Active</Text>
              </Pressable>
              <Pressable
                onPress={() => setView('Completed')}
                style={[styles.segmentBtn, done && styles.segmentOn]}
              >
                <Text style={[styles.segmentText, done && styles.segmentTextOn]}>Completed</Text>
              </Pressable>
            </View>
            <View style={styles.searchLine}>
              <View style={styles.search}>
                <Text style={styles.searchGlyph}>⌕</Text>
                <AppTextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search address or suburb"
                  placeholderTextColor="#82908a"
                  style={styles.searchInput}
                  autoCorrect={false}
                  autoCapitalize="words"
                />
              </View>
              <Pressable onPress={() => setFiltersOpen(true)} style={styles.filterBtn}>
                <Text style={styles.filterText}>☷ Filter</Text>
                {filterCount > 0 ? (
                  <View style={styles.filterCount}>
                    <Text style={styles.filterCountText}>{filterCount}</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
            {filterCount > 0 ? (
              <View style={styles.appliedRow}>
                <View style={styles.applied}>
                  <Text style={styles.appliedText}>Filters applied</Text>
                </View>
                <Pressable
                  onPress={() => {
                    setDateFilter('any');
                    setTypeFilter('all');
                  }}
                >
                  <Text style={styles.textButton}>Clear</Text>
                </Pressable>
              </View>
            ) : null}
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Text style={styles.countLine}>
              {done
                ? 'Completed inspections'
                : `${rows.length} active inspection${rows.length === 1 ? '' : 's'}`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          loading && catalog.length === 0 ? (
            <ActivityIndicator color={shell.green} style={{ marginTop: 32 }} />
          ) : (
            <EmptyState
              tone="light"
              icon="clipboard-outline"
              title={
                query || filterCount
                  ? 'No matching inspections'
                  : done
                    ? 'No completed inspections'
                    : 'No active inspections'
              }
              description={
                query || filterCount
                  ? 'Try another address, or clear the filters.'
                  : done
                    ? 'Finished inspections will show here.'
                    : 'Accepted jobs that are overdue, today, or upcoming will show here.'
              }
            />
          )
        }
        ListFooterComponent={
          <Text style={styles.note}>
            Filters combine date, inspection type, suburb and status.
          </Text>
        }
        renderItem={({ item }) => (
          <InspectJobRow job={item} completed={done} onOpen={goJob} onAction={goHref} />
        )}
      />
      <FilterSheet
        visible={filtersOpen}
        subtitle="Narrow the inspection list"
        onClose={() => setFiltersOpen(false)}
        onReset={() => {
          setDateFilter('any');
          setTypeFilter('all');
        }}
      >
        <FilterSection title="Inspection type">
          <FilterOption label="All" active={typeFilter === 'all'} onPress={() => setTypeFilter('all')} />
          {CORE_INSPECTION_TYPES.map((type) => (
            <FilterOption
              key={type}
              label={INSPECTION_TYPE_LABEL[type]}
              active={typeFilter === type}
              tone={inspectionTypeTone[type]}
              onPress={() => setTypeFilter(type)}
            />
          ))}
        </FilterSection>
        <FilterSection title="Date">
          {DATE_OPTIONS.map((option) => (
            <FilterOption
              key={option.id}
              label={option.label}
              active={dateFilter === option.id}
              onPress={() => setDateFilter(option.id)}
            />
          ))}
        </FilterSection>
      </FilterSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shell.white },
  list: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, flexGrow: 1 },
  screenHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 4 },
  title: { color: shell.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  sub: { color: shell.muted, fontSize: 14, marginTop: 6 },
  iconButton: { padding: 4 },
  iconGlyph: { color: '#62716b', fontSize: 17 },
  segment: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 12,
    marginBottom: 9,
    padding: 3,
    backgroundColor: shell.track,
    borderRadius: 10,
  },
  segmentBtn: { flex: 1, borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  segmentOn: {
    backgroundColor: shell.white,
    shadowColor: '#173326',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  segmentText: { color: shell.muted, fontSize: 14, fontWeight: '600' },
  segmentTextOn: { color: shell.greenDark, fontWeight: '800' },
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
    marginBottom: 10,
  },
  applied: { backgroundColor: '#eff7f3', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 5 },
  appliedText: { color: '#386655', fontSize: 13, fontWeight: '700' },
  textButton: { color: shell.greenDark, fontSize: 14, fontWeight: '700' },
  countLine: { color: shell.muted, fontSize: 14, marginTop: 10, marginBottom: 10 },
  error: { color: shell.red, fontSize: 13, marginBottom: 8 },
  note: { color: shell.muted, fontSize: 13, textAlign: 'center', paddingVertical: 6 },
});
