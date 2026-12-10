import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAccount } from '@/src/account/account-context';
import { useLedger } from '@/src/account/ledger-context';
import { useAuth } from '@/src/auth/auth-context';
import {
  REGISTRATION_STATUS_LABEL,
  type RegistrationStatusKey,
} from '@/src/constants/inspector-registration';
import { displayName, formatCurrency, formatDate, personInitials } from '@/src/lib/datetime';
import { loadPoolLocationPrefs } from '@/src/lib/pool-location';
import {
  earningsPath,
  helpPath,
  notificationsPath,
  profilePath,
  settingsPath,
  weeklyAvailabilityPath,
} from '@/src/lib/routes';
import { openSingleton } from '@/src/lib/singleton-route';
import { useOffline } from '@/src/offline/offline-context';
import { shell } from '@/src/theme';
import { AppHeader } from '@/src/ui/app-header';

type MenuIcon = ComponentProps<typeof Ionicons>['name'];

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
  const { registration, selfManaged, agencyName } = useAccount();
  const { weeklyEarnings, unclaimedEarnings } = useLedger();
  const { pendingSync } = useOffline();
  const [serviceArea, setServiceArea] = useState('Set your service area');
  const name = user ? displayName(user) : 'Inspector';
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
  const licenceLine = approved
    ? 'Approved · details up to date'
    : (statusLabel(registration?.registrationStatus) ?? 'Add your licence details');

  useEffect(() => {
    void loadPoolLocationPrefs().then((prefs) => {
      const place = prefs.origin?.label ?? 'Current location';
      const radius = prefs.radiusKm == null ? 'any distance' : `within ${prefs.radiusKm} km`;
      setServiceArea(`${place} · ${radius}`);
    });
  }, []);

  return (
    <View style={styles.safe}>
      <AppHeader variant="workspace" title="Profile" tone="light" actions="bar" />
      <ScrollView contentContainerStyle={styles.inner}>
        <View style={styles.screenHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.screenTitle}>Profile</Text>
            <Text style={styles.screenSub}>Account and preferences</Text>
          </View>
          <Pressable
            onPress={() => open(settingsPath)}
            accessibilityLabel="Profile settings"
            style={styles.iconButton}
          >
            <Ionicons name="settings-outline" size={18} color="#62716b" />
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
            <Pressable onPress={() => open(profilePath)}>
              <Text style={styles.link}>Personal details ›</Text>
            </Pressable>
          </View>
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
              subtitle="Push and email preferences"
              onPress={() => open(notificationsPath)}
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
              icon="location-outline"
              title="Service area"
              subtitle={serviceArea}
              onPress={() => open('/pool')}
            />
            <MenuRow
              icon="reader-outline"
              title="Licences & registration"
              subtitle={licenceLine}
              onPress={() => open(profilePath)}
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
              subtitle={
                pendingSync > 0
                  ? `${pendingSync} change${pendingSync === 1 ? '' : 's'} waiting to sync`
                  : 'Push and email preferences'
              }
              onPress={() => open(notificationsPath)}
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
  screenTitle: { color: shell.ink, fontSize: 20, fontWeight: '700', letterSpacing: -0.7 },
  screenSub: { color: shell.muted, fontSize: 11, marginTop: 4 },
  iconButton: { padding: 4 },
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
  name: { color: shell.ink, fontSize: 15, fontWeight: '800' },
  role: { color: shell.muted, fontSize: 9, lineHeight: 14, marginTop: 3 },
  link: { color: shell.greenDark, fontSize: 11, fontWeight: '700', paddingVertical: 5 },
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
  kicker: { color: shell.muted, fontSize: 9, fontWeight: '700', letterSpacing: 0.6 },
  summaryValue: { color: shell.ink, fontSize: 21, fontWeight: '800', marginTop: 4 },
  unclaimed: { color: shell.amber, fontSize: 13, fontWeight: '800', marginTop: 6 },
  agency: { color: shell.ink, fontSize: 15, fontWeight: '700', marginTop: 4 },
  section: { color: shell.ink, fontSize: 13, fontWeight: '700', marginTop: 16, marginBottom: 9 },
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
  rowTitle: { color: shell.ink, fontSize: 11, fontWeight: '700', marginBottom: 3 },
  rowSub: { color: shell.muted, fontSize: 9, lineHeight: 14 },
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
  member: { color: shell.muted, fontSize: 11, textAlign: 'center', marginTop: 12 },
});
