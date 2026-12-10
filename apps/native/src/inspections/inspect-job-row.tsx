import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAccount } from '@/src/account/account-context';
import { INSPECTION_PAY_LABEL } from '@/src/constants/inspection';
import { useInspections } from '@/src/inspections/inspections-context';
import { formatInspectTime, startOfLocalDay } from '@/src/lib/datetime';
import { isOverdueInspection } from '@/src/lib/inspector-job-filters';
import {
  jobInspectionContinuing,
  jobInspectionStarted,
  jobPrimaryAction,
} from '@/src/lib/inspection-job-cta';
import { propertyAddressLines } from '@/src/lib/property-address';
import type { InspectionJob } from '@/src/lib/types';
import { shell } from '@/src/theme';

function clock(iso?: string | null): string {
  if (!iso) return '';
  return formatInspectTime(iso).replace(/\b(AM|PM)\b/g, (part) => part.toLowerCase());
}

function whenLine(job: InspectionJob): string {
  const iso = job.scheduledTime || job.scheduledDate;
  const when = new Date(iso);
  const time = clock(iso);
  if (Number.isNaN(when.getTime())) return time;
  if (isOverdueInspection(job)) {
    const jobDay = new Date(when);
    jobDay.setHours(0, 0, 0, 0);
    const days = Math.max(1, Math.round((startOfLocalDay().getTime() - jobDay.getTime()) / 86_400_000));
    return `Overdue · ${days} day${days === 1 ? '' : 's'}`;
  }
  const jobDay = new Date(when);
  jobDay.setHours(0, 0, 0, 0);
  const diff = Math.round((jobDay.getTime() - startOfLocalDay().getTime()) / 86_400_000);
  if (diff === 0) return `Today · ${time}`;
  if (diff === 1) return `Tomorrow · ${time}`;
  const day = new Intl.DateTimeFormat('en-AU', { weekday: 'short' }).format(when);
  return `${day} · ${time}`;
}

function completedWhen(job: InspectionJob): string {
  const when = new Date(job.scheduledTime || job.scheduledDate);
  if (Number.isNaN(when.getTime())) return 'Completed';
  const day = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short' }).format(when);
  return `Completed · ${day}`;
}

function tagColors(job: InspectionJob, completed?: boolean) {
  if (completed) return { text: shell.greenDark, bg: shell.greenSoft };
  if (isOverdueInspection(job)) return { text: shell.red, bg: shell.redSoft };
  return { text: shell.blue, bg: shell.blueSoft };
}

export const InspectJobRow = memo(function InspectJobRow({
  job,
  completed,
  onOpen,
  onAction,
}: {
  job: InspectionJob;
  completed?: boolean;
  onOpen: (id: string) => void;
  onAction: (href: string) => void;
}) {
  const { getDraft } = useInspections();
  const { selfManaged } = useAccount();
  const draft = getDraft(job.id);
  const started = jobInspectionStarted(job, draft);
  const action = jobPrimaryAction(job, started, selfManaged);
  const tag = tagColors(job, completed);
  const { street, locality } = propertyAddressLines(job);
  const iso = job.scheduledTime || job.scheduledDate;
  const extra = completed
    ? ''
    : isOverdueInspection(job)
      ? `Due ${clock(iso)}`
      : INSPECTION_PAY_LABEL[job.type];
  const place = [locality, extra].filter(Boolean).join(' · ');
  const status = completed
    ? 'Report submitted'
    : job.status === 'awaiting_approval' || job.awaitingAgentPayment
      ? action.label
      : started || job.status === 'in_progress'
        ? 'In progress'
        : isOverdueInspection(job)
          ? 'Report not started'
          : 'Scheduled';
  const secondary = Boolean(completed || action.disabled);
  const label = completed ? 'Details' : action.disabled ? 'Details' : jobInspectionContinuing(job, draft) ? 'Continue' : 'Start inspection';

  return (
    <Pressable onPress={() => onOpen(job.id)} style={styles.card}>
      <View style={styles.top}>
        <Text style={[styles.tag, { color: tag.text, backgroundColor: tag.bg }]}>
          {INSPECTION_PAY_LABEL[job.type]}
        </Text>
        <Text style={styles.tiny}>{completed ? completedWhen(job) : whenLine(job)}</Text>
      </View>
      <Text style={styles.street} numberOfLines={2}>
        {street}
      </Text>
      {place ? (
        <Text style={styles.tiny} numberOfLines={1}>
          {place}
        </Text>
      ) : null}
      <View style={styles.footer}>
        <Text style={styles.tiny} numberOfLines={1}>
          {status}
        </Text>
        <Pressable
          onPress={() => {
            if (secondary) onOpen(job.id);
            else onAction(action.href);
          }}
          style={[styles.action, secondary && styles.actionSecondary]}
        >
          <Text style={[styles.actionText, secondary && styles.actionTextSecondary]}>{label}</Text>
        </Pressable>
      </View>
    </Pressable>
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
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    borderRadius: 6,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  street: { color: shell.ink, fontSize: 13, fontWeight: '700', marginTop: 7, marginBottom: 4 },
  tiny: { color: shell.muted, fontSize: 9, lineHeight: 14, flexShrink: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
  },
  action: {
    backgroundColor: shell.green,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  actionSecondary: {
    backgroundColor: shell.white,
    borderWidth: 1,
    borderColor: '#dce5e0',
  },
  actionText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  actionTextSecondary: { color: '#33423c' },
});
