import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAccount } from '@/src/account/account-context';
import { useLedger } from '@/src/account/ledger-context';
import { useAuth } from '@/src/auth/auth-context';
import { INSPECTOR_HOURLY_RATE_AUD } from '@/src/constants/inspection';
import {
  REGISTRATION_STATUS_LABEL,
  type RegistrationStatusKey,
} from '@/src/constants/inspector-registration';
import { displayName, formatCurrency, formatDate, personInitials } from '@/src/lib/datetime';
import {
  earningsPath,
  helpPath,
  notificationPreferencesPath,
  profilePath,
  registerPath,
  settingsPath,
  weeklyAvailabilityPath,
} from '@/src/lib/routes';
import { openSingleton } from '@/src/lib/singleton-route';
import { shell } from '@/src/theme';
import { ShellBar } from '@/src/ui/app-header';

type MenuIcon = ComponentProps<typeof Ionicons>['name'];

function Detail({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function statusLabel(status?: string | null): string | undefined {
  if (!status) return undefined;
  if (status in REGISTRATION_STATUS_LABEL) {
    return REGISTRATION_STATUS_LABEL[status as RegistrationStatusKey];
  }
  return status;
}

function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: MenuIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={15} color={shell.greenDark} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSub} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

export default function MoreScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { profile, registration, draft, accessLevel, tribunalQualified, selfManaged, agencyName } =
    useAccount();
  const { weeklyEarnings, unclaimedEarnings } = useLedger();
  const name = user ? displayName(user) : displayName(profile ?? {});
  const initials = personInitials({
    firstName: user?.firstName,
    lastName: user?.lastName,
    fullName: name,
    email: user?.email,
  });
  const approved = registration?.registrationStatus === 'approved';
  const roleLine = selfManaged
    ? `Property manager · ${agencyName ?? 'Your agency'}`
    : approved
      ? 'Inspector · Approved'
      : `Inspector · ${statusLabel(registration?.registrationStatus) ?? 'Profile'}`;
  const open = (href: string) => openSingleton(router, pathname, href);
  const email = registration?.email ?? profile?.email ?? user?.email;
  const mobile = registration?.mobile ?? profile?.phone ?? draft?.mobile;
  const accountLast4 = draft?.bankAccountNumber
    ? draft.bankAccountNumber.slice(-4)
    : registration?.bankAccountLast4;

  return (
    <View style={styles.safe}>
      <ShellBar />
      <ScrollView contentContainerStyle={styles.inner}>
        <View style={styles.screenHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.screenTitle}>Profile</Text>
            <Text style={styles.screenSub}>Account and preferences</Text>
          </View>
          <Pressable
            onPress={() => open(settingsPath)}
            accessibilityLabel="Settings"
            style={styles.settingsBtn}
          >
            <Ionicons name="settings-outline" size={16} color={shell.greenDark} />
            <Text style={styles.settingsText}>Settings</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.initials}>{initials}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.role} numberOfLines={1}>
              {roleLine}
            </Text>
          </View>
        </View>

        <View style={styles.details}>
          <Text style={styles.section}>Personal details</Text>
          <Detail label="Email" value={email} />
          <Detail label="Mobile" value={mobile} />
          <Detail label="Date of birth" value={draft?.dateOfBirth ? formatDate(draft.dateOfBirth) : undefined} />
          <Detail label="Address" value={draft?.residentialAddress} />
          <Detail label="ABN" value={registration?.abn ?? draft?.abn} />
          <Detail label="Access level" value={accessLevel ? `Level ${accessLevel}` : undefined} />
          {registration ? (
            <>
              <Detail label="Licence type" value={registration.licenceType} />
              <Detail label="Licence no." value={registration.licenceNumber} />
              <Detail
                label="Licence expiry"
                value={registration.licenceExpiry ? formatDate(registration.licenceExpiry) : undefined}
              />
              <Detail
                label="Service regions"
                value={registration.serviceRegions.length ? registration.serviceRegions.join(', ') : undefined}
              />
              <Detail
                label="Tribunal"
                value={tribunalQualified ? 'Qualified' : 'Not marked as tribunal qualified'}
              />
            </>
          ) : null}
          {!selfManaged && registration ? (
            <>
              <Detail label="Account name" value={draft?.bankAccountName} />
              <Detail label="BSB" value={draft?.bankBsb} />
              <Detail label="Account" value={accountLast4 ? `••••${accountLast4}` : undefined} />
              <Detail label="Labour rate" value={`$${INSPECTOR_HOURLY_RATE_AUD}/hour`} />
            </>
          ) : null}
          {selfManaged ? null : (
            <Pressable onPress={() => open(registerPath)} style={styles.update}>
              <Text style={styles.link}>Update registration ›</Text>
            </Pressable>
          )}
        </View>

        {selfManaged ? (
          <View style={styles.summary}>
            <Text style={styles.kicker}>AGENCY</Text>
            <Text style={styles.agency}>{agencyName ?? 'Your agency'}</Text>
            <Text style={styles.role}>Property manager</Text>
          </View>
        ) : (
          <Pressable onPress={() => open(earningsPath)} style={styles.summary}>
            <View style={styles.summaryCol}>
              <Text style={styles.kicker}>PAYMENTS THIS WEEK</Text>
              <Text style={styles.summaryValue}>{formatCurrency(weeklyEarnings)}</Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={styles.kicker}>UNCLAIMED</Text>
              <Text style={styles.unclaimed}>{formatCurrency(unclaimedEarnings)}</Text>
            </View>
            <Text style={styles.link}>›</Text>
          </Pressable>
        )}

        {selfManaged ? (
          <View>
            <Text style={styles.section}>Account</Text>
            <MenuRow
              icon="business-outline"
              title="Agency access"
              subtitle="Agency and role details"
              onPress={() => open(profilePath)}
            />
            <MenuRow
              icon="notifications-outline"
              title="Notifications"
              subtitle="Notification preferences"
              onPress={() => open(notificationPreferencesPath)}
            />
            <MenuRow
              icon="help-circle-outline"
              title="Help & support"
              subtitle="Contact CROSSUB support"
              onPress={() => open(helpPath)}
            />
          </View>
        ) : (
          <View>
            <Text style={styles.section}>Work settings</Text>
            <MenuRow
              icon="time-outline"
              title="Availability"
              subtitle="Choose when you can accept jobs"
              onPress={() => open(weeklyAvailabilityPath)}
            />
            <MenuRow
              icon="cash-outline"
              title="Payments"
              subtitle="History and payout details"
              onPress={() => open(earningsPath)}
            />
            <Text style={styles.section}>App</Text>
            <MenuRow
              icon="notifications-outline"
              title="Notifications"
              subtitle="Notification preferences"
              onPress={() => open(notificationPreferencesPath)}
            />
            <MenuRow
              icon="help-circle-outline"
              title="Help & support"
              subtitle="Contact CROSSUB support"
              onPress={() => open(helpPath)}
            />
          </View>
        )}

        <Pressable
          onPress={() => {
            void logout();
          }}
          style={styles.signOut}
        >
          <Ionicons name="log-out-outline" size={18} color={shell.red} />
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>

        {registration?.submittedAt ? (
          <Text style={styles.member}>
            Member since {formatDate(registration.submittedAt)}
            {registration.reviewedAt
              ? ` · Last reviewed ${formatDate(registration.reviewedAt)}`
              : ''}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shell.white },
  inner: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 32 },
  screenHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  screenTitle: { color: shell.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  screenSub: { color: shell.muted, fontSize: 14, marginTop: 6 },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: shell.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  settingsText: { color: shell.greenDark, fontSize: 14, fontWeight: '700' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e1f3eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: shell.greenDark, fontSize: 16, fontWeight: '800' },
  name: { color: shell.ink, fontSize: 18, fontWeight: '800' },
  role: { color: shell.muted, fontSize: 13, lineHeight: 18, marginTop: 3 },
  link: { color: shell.greenDark, fontSize: 14, fontWeight: '700', paddingVertical: 5 },
  details: {
    borderWidth: 1,
    borderColor: shell.line,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    gap: 8,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  detailLabel: { color: shell.muted, fontSize: 14 },
  detailValue: { color: shell.ink, fontSize: 14, fontWeight: '600', flex: 1, textAlign: 'right' },
  update: { alignSelf: 'flex-start' },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#f5faf7',
    borderWidth: 1,
    borderColor: shell.line,
    borderRadius: 13,
    padding: 12,
    marginBottom: 8,
  },
  summaryCol: { flex: 1 },
  kicker: { color: shell.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  summaryValue: { color: shell.ink, fontSize: 21, fontWeight: '800', marginTop: 4 },
  unclaimed: { color: shell.amber, fontSize: 13, fontWeight: '800', marginTop: 6 },
  agency: { color: shell.ink, fontSize: 15, fontWeight: '700', marginTop: 4 },
  section: { color: shell.ink, fontSize: 18, fontWeight: '800', marginTop: 8, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    backgroundColor: shell.white,
    borderWidth: 1,
    borderColor: shell.line,
    borderRadius: 11,
    marginBottom: 7,
  },
  rowIcon: {
    width: 29,
    height: 29,
    borderRadius: 9,
    backgroundColor: '#eff8f4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { color: shell.ink, fontSize: 15, fontWeight: '700', marginBottom: 3 },
  rowSub: { color: shell.muted, fontSize: 13, lineHeight: 18 },
  chev: { color: '#98a39e', fontSize: 18 },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#f0d0d2',
    backgroundColor: shell.redSoft,
    borderRadius: 11,
    paddingVertical: 14,
    marginTop: 12,
  },
  signOutText: { color: shell.red, fontWeight: '700' },
  member: { color: shell.muted, fontSize: 13, textAlign: 'center', marginTop: 12 },
});
