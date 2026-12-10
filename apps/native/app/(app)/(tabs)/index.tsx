import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAccount } from '@/src/account/account-context';
import { useAuth } from '@/src/auth/auth-context';
import { INSPECTION_PAY_LABEL } from '@/src/constants/inspection';
import { useInspections } from '@/src/inspections/inspections-context';
import { JobReminders } from '@/src/jobs/job-reminders';
import { displayName, greetingForNow } from '@/src/lib/datetime';
import { propertyAddressLines } from '@/src/lib/property-address';
import { jobDetail, profilePath, weeklyAvailabilityPath } from '@/src/lib/routes';
import type { InspectionJob } from '@/src/lib/types';
import { PendingSyncBanner } from '@/src/offline/pending-sync-banner';
import { shell } from '@/src/theme';
import { AppHeader } from '@/src/ui/app-header';

const brandMark = require('@/assets/images/brand-mark.png');

function timeParts(iso?: string | null): { clock: string; period: string } {
  const when = iso ? new Date(iso) : new Date(NaN);
  if (Number.isNaN(when.getTime())) return { clock: '–', period: '' };
  const formatted = new Intl.DateTimeFormat('en-AU', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(when);
  const match = formatted.match(/^(.*)\s*(am|pm)$/i);
  if (!match) return { clock: formatted, period: '' };
  return { clock: match[1].trim(), period: match[2].toUpperCase() };
}

function durationLine(label?: string | null): string {
  const text = label?.trim();
  if (!text) return '';
  if (/^(approx|about)\b/i.test(text)) return text.replace(/^about\b/i, 'Approx.');
  return `Approx. ${text}`;
}

function ScheduleCard({
  job,
  onOpen,
}: {
  job: InspectionJob;
  onOpen: () => void;
}) {
  const { street, locality } = propertyAddressLines(job);
  const time = timeParts(job.scheduledTime || job.scheduledDate);
  const duration = durationLine(job.durationLabel);
  const type = `${INSPECTION_PAY_LABEL[job.type]} inspection`;
  return (
    <View style={styles.card}>
      <Pressable onPress={onOpen} style={styles.cardTop}>
        <View style={styles.timeCol}>
          <Text style={styles.timeClock} numberOfLines={1}>
            {time.clock}
          </Text>
          {time.period ? <Text style={styles.timePeriod}>{time.period}</Text> : null}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.type}>{type}</Text>
          <Text style={styles.street} numberOfLines={2}>
            {street}
          </Text>
          {locality ? (
            <Text style={styles.locality} numberOfLines={1}>
              {locality}
            </Text>
          ) : null}
          {duration ? (
            <View style={styles.duration}>
              <Ionicons name="time-outline" size={13} color={shell.muted} />
              <Text style={styles.durationText}>{duration}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.chev}>›</Text>
      </Pressable>
      <Pressable onPress={onOpen} style={styles.viewBtn}>
        <Text style={styles.viewBtnText}>View inspection</Text>
      </Pressable>
    </View>
  );
}

export default function HomeScreen() {
  const { todaysJobs, refreshing, error, refresh } = useInspections();
  const { selfManaged } = useAccount();
  const { user } = useAuth();
  const router = useRouter();
  const name = user ? displayName(user) : '';
  const first = user?.firstName?.trim() || name.split(' ')[0] || 'there';
  const todayLabel = new Intl.DateTimeFormat('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
  const countLabel = `${todaysJobs.length} inspection${todaysJobs.length === 1 ? '' : 's'}`;
  const openJob = (id: string) => router.push(jobDetail(id) as never);

  return (
    <View style={styles.safe}>
      <AppHeader variant="workspace" tone="light" actions="bar" mark={brandMark} />
      <ScrollView
        contentContainerStyle={styles.inner}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void refresh();
            }}
            tintColor={shell.green}
          />
        }
      >
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PendingSyncBanner />
        <JobReminders />

        <Text style={styles.greeting} numberOfLines={2}>
          {greetingForNow()}, {first}
        </Text>
        <Text style={styles.date}>{todayLabel}</Text>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Today's schedule</Text>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{countLabel}</Text>
          </View>
          <Pressable onPress={() => router.push('/inspect' as never)} style={styles.viewAll}>
            <Text style={styles.viewAllText}>View all ›</Text>
          </Pressable>
        </View>

        {todaysJobs.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No inspections scheduled</Text>
          </View>
        ) : (
          todaysJobs.map((job) => (
            <ScheduleCard key={job.id} job={job} onOpen={() => openJob(job.id)} />
          ))
        )}

        <Pressable
          onPress={() =>
            router.push((selfManaged ? profilePath : weeklyAvailabilityPath) as never)
          }
          style={styles.availability}
        >
          <Ionicons name="calendar-outline" size={18} color={shell.greenDark} />
          <Text style={styles.availabilityText}>My availability</Text>
          <Text style={styles.chev}>›</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shell.white },
  inner: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 28 },
  error: { color: shell.red, marginBottom: 8 },
  greeting: {
    color: shell.ink,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  date: { color: shell.muted, fontSize: 14, marginTop: 6 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 22,
    marginBottom: 14,
  },
  sectionTitle: { color: shell.ink, fontSize: 18, fontWeight: '800' },
  countPill: {
    backgroundColor: shell.track,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countText: { color: shell.muted, fontSize: 11, fontWeight: '600' },
  viewAll: { marginLeft: 'auto' },
  viewAllText: { color: shell.greenDark, fontSize: 13, fontWeight: '700' },
  empty: {
    backgroundColor: shell.track,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  emptyText: { color: shell.muted, fontSize: 14 },
  card: {
    borderWidth: 1,
    borderColor: shell.line,
    backgroundColor: shell.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  timeCol: {
    borderRightWidth: 2,
    borderRightColor: shell.line,
    paddingRight: 12,
    marginRight: 2,
  },
  timeClock: { color: shell.ink, fontSize: 20, fontWeight: '800' },
  timePeriod: { color: shell.muted, fontSize: 11, fontWeight: '700', marginTop: 2 },
  cardBody: { flex: 1, minWidth: 0 },
  type: { color: shell.greenDark, fontSize: 13, fontWeight: '700' },
  street: { color: shell.ink, fontSize: 16, fontWeight: '800', marginTop: 4 },
  locality: { color: shell.muted, fontSize: 13, marginTop: 2 },
  duration: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  durationText: { color: shell.muted, fontSize: 12 },
  chev: { color: '#98a39e', fontSize: 22, lineHeight: 24 },
  viewBtn: {
    marginTop: 14,
    backgroundColor: shell.green,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  viewBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  availability: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: shell.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  availabilityText: { flex: 1, color: shell.ink, fontSize: 15, fontWeight: '700' },
});
