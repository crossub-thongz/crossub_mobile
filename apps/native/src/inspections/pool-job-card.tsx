import { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { INSPECTION_PAY_LABEL } from '@/src/constants/inspection';
import { formatCurrency, formatInspectTime, startOfLocalDay } from '@/src/lib/datetime';
import { isPoolJob } from '@/src/lib/inspector-job-filters';
import { propertyAddressLines } from '@/src/lib/property-address';
import {
  computeTravelEstimate,
  formatDistanceKm,
  jobDestination,
  type GeoPoint,
} from '@/src/lib/travel';
import type { InspectionJob } from '@/src/lib/types';
import { inspectionTypeTone, shell } from '@/src/theme';

function clock(iso?: string | null): string {
  if (!iso) return '';
  return formatInspectTime(iso).replace(/\b(AM|PM)\b/g, (part) => part.toLowerCase());
}

function whenLine(job: InspectionJob): string {
  const iso = job.scheduledTime || job.scheduledDate;
  const when = new Date(iso);
  const time = clock(iso);
  if (Number.isNaN(when.getTime())) return time;
  const jobDay = new Date(when);
  jobDay.setHours(0, 0, 0, 0);
  const diff = Math.round((jobDay.getTime() - startOfLocalDay().getTime()) / 86_400_000);
  if (diff === 0) return `Today · ${time}`;
  if (diff === 1) return `Tomorrow · ${time}`;
  const day = new Intl.DateTimeFormat('en-AU', { weekday: 'short' }).format(when);
  return `${day} · ${time}`;
}

export const PoolJobCard = memo(function PoolJobCard({
  job,
  busy,
  receiving,
  origin,
  onAccept,
  onDetails,
}: {
  job: InspectionJob;
  busy?: boolean;
  receiving?: boolean;
  origin?: GeoPoint | null;
  onAccept: (id: string) => void;
  onDetails: (id: string) => void;
}) {
  const { street, locality } = propertyAddressLines(job);
  const travel = computeTravelEstimate(origin, jobDestination(job));
  const showActions = isPoolJob(job);
  const acceptDisabled = busy || receiving === false;
  const distance = travel ? formatDistanceKm(travel.distanceKm) : null;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View
          style={[
            styles.tag,
            {
              borderColor: inspectionTypeTone[job.type].text,
              backgroundColor: inspectionTypeTone[job.type].bg,
            },
          ]}
        >
          <Text style={[styles.tagText, { color: inspectionTypeTone[job.type].text }]}>
            {INSPECTION_PAY_LABEL[job.type]}
          </Text>
        </View>
        <Text style={styles.tiny}>{whenLine(job)}</Text>
      </View>
      <Text style={styles.street} numberOfLines={2}>
        {street}
      </Text>
      <Text style={styles.tiny} numberOfLines={1}>
        {[locality, distance].filter(Boolean).join(' · ')}
      </Text>
      <View style={styles.meta}>
        <Text style={styles.tiny}>{job.durationLabel ? `◷ ${job.durationLabel}` : ''}</Text>
        <Text style={styles.fee}>
          {formatCurrency(job.laborAmount)} <Text style={styles.feeLabel}>Est. fee</Text>
        </Text>
      </View>
      {showActions ? (
        <View style={styles.actions}>
          <Pressable onPress={() => onDetails(job.id)} style={styles.details}>
            <Text style={styles.detailsText}>Details</Text>
          </Pressable>
          <Pressable
            onPress={() => onAccept(job.id)}
            disabled={acceptDisabled}
            style={[styles.accept, acceptDisabled && styles.disabled]}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.acceptText}>Accept job</Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: shell.line,
    backgroundColor: shell.white,
    borderRadius: 13,
    padding: 12,
    marginBottom: 9,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tag: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  tagText: { fontSize: 12, fontWeight: '800' },
  street: { color: shell.ink, fontSize: 16, fontWeight: '800', marginTop: 8 },
  tiny: { color: shell.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  fee: { color: '#9a5b11', fontSize: 15, fontWeight: '800' },
  feeLabel: { color: shell.muted, fontSize: 13, fontWeight: '500' },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  details: {
    borderWidth: 1,
    borderColor: '#dce5e0',
    backgroundColor: shell.white,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  detailsText: { color: '#33423c', fontSize: 15, fontWeight: '700' },
  accept: {
    backgroundColor: shell.green,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.55 },
});
