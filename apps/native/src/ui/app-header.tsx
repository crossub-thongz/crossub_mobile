import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAccount } from '@/src/account/account-context';
import { useAuth } from '@/src/auth/auth-context';
import { useInbox } from '@/src/inbox/inbox-context';
import { useInspections } from '@/src/inspections/inspections-context';
import {
  displayName,
  formatLongDate,
  greetingForNow,
  headerBadge,
  personInitials,
} from '@/src/lib/datetime';
import { openSingleton } from '@/src/lib/singleton-route';
import { colors, shell } from '@/src/theme';
import { BackLabelButton } from '@/src/ui/back-label';
import { MORE_NAV_SECTIONS, moreNavForLevel } from '@/src/ui/more-nav';

const brandMark = require('@/assets/images/brand-mark.png');

/** Home app bar: tenant mark, messages, and notifications. Other tabs put their name beside the icon. */
export function ShellBar({
  section,
}: {
  section?: { label: string; icon: keyof typeof Ionicons.glyphMap };
} = {}) {
  return (
    <AppHeader
      variant="workspace"
      tone="light"
      actions="bar"
      mark={section ? undefined : brandMark}
      title={section?.label}
      leadingIcon={section?.icon}
    />
  );
}

export function AppHeader({
  variant = 'default',
  title,
  backHref,
  tone = 'dark',
  actions = 'full',
  mark,
  leadingIcon,
}: {
  variant?: 'default' | 'home' | 'workspace';
  title?: string;
  backHref?: string;
  tone?: 'dark' | 'light';
  /** `bar` matches the demo app bar: messages and notifications only. */
  actions?: 'full' | 'bar';
  /** Symbol only. Replaces the title when set. */
  mark?: ImageSourcePropType;
  /** Section icon drawn beside `title` in the workspace bar. */
  leadingIcon?: keyof typeof Ionicons.glyphMap;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { height: windowHeight } = useWindowDimensions();
  const { user, logout } = useAuth();
  const { accessLevel, selfManaged, agencyName } = useAccount();
  const moreNav = useMemo(
    () => moreNavForLevel(accessLevel, { selfManaged }),
    [accessLevel, selfManaged],
  );
  const { receivingJobs, toggleReceivingJobs } = useInspections();
  const { unreadMessages, unreadNotifications } = useInbox();
  const [moreOpen, setMoreOpen] = useState(false);
  const name = user ? displayName(user) : '';
  const initials = personInitials({
    firstName: user?.firstName,
    lastName: user?.lastName,
    fullName: name,
    email: user?.email,
  });
  const isMessageThread = /\/messages\/[^/]+/.test(pathname);
  const showReceiving = Boolean(user) && !isMessageThread && !selfManaged;
  const showMessages = Boolean(user) && !isMessageThread;
  const menuMaxHeight = Math.round(windowHeight * 0.78);
  const light = tone === 'light';
  const iconColor = light ? '#62716b' : colors.muted;
  const barIcon = actions === 'bar' ? 17 : 20;
  const accent = light ? shell.greenDark : colors.primary;

  const go = (href: string) => {
    setMoreOpen(false);
    openSingleton(router, pathname, href);
  };

  const actionRow = (
    <View style={[styles.actions, actions === 'bar' && styles.actionsBar, variant === 'home' && styles.homeActions]}>
      {actions === 'full' && showReceiving ? (
        <Pressable
          onPress={toggleReceivingJobs}
          accessibilityLabel={receivingJobs ? 'Receiving jobs' : 'On break'}
          style={[
            styles.receiving,
            receivingJobs
              ? light
                ? styles.receivingOnLight
                : styles.receivingOn
              : light
                ? styles.receivingOffLight
                : styles.receivingOff,
          ]}
        >
          <Ionicons
            name={receivingJobs ? 'radio-outline' : 'cafe-outline'}
            size={14}
            color={receivingJobs ? (light ? shell.greenDark : '#6ee7b7') : light ? shell.red : '#fca5a5'}
          />
          <Text
            numberOfLines={1}
            style={[
              styles.receivingText,
              receivingJobs
                ? light
                  ? styles.receivingTextOnLight
                  : styles.receivingTextOn
                : light
                  ? styles.receivingTextOffLight
                  : styles.receivingTextOff,
            ]}
          >
            {receivingJobs ? 'Receiving' : 'Break'}
          </Text>
        </Pressable>
      ) : null}

      {showMessages ? (
        <Pressable
          onPress={() => go('/messages')}
          style={[styles.iconBtn, actions === 'bar' && styles.iconBtnBar]}
          accessibilityLabel={
            unreadMessages > 0 ? `Messages, ${unreadMessages} unread` : 'Messages'
          }
        >
          <Ionicons name="chatbox-outline" size={barIcon} color={iconColor} />
          {unreadMessages > 0 ? (
            actions === 'bar' ? (
              <View style={styles.barDot} />
            ) : (
              <View style={styles.messageBadge}>
                <Text style={styles.messageBadgeText}>
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </Text>
              </View>
            )
          ) : null}
        </Pressable>
      ) : null}

      <Pressable
        onPress={() => go('/notifications')}
        style={[styles.iconBtn, actions === 'bar' && styles.iconBtnBar]}
        accessibilityLabel={
          unreadNotifications > 0
            ? `Notifications, ${unreadNotifications} unread`
            : 'Notifications'
        }
      >
        <Ionicons name="notifications-outline" size={barIcon} color={iconColor} />
        {unreadNotifications > 0 ? (
          <View style={actions === 'bar' ? styles.barDot : styles.notifDot} />
        ) : null}
      </Pressable>

      {actions === 'full' ? (
        <Pressable
          onPress={() => setMoreOpen((open) => !open)}
          style={styles.iconBtn}
          accessibilityLabel="Menu"
        >
          <Ionicons name="menu" size={20} color={iconColor} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, light && styles.safeLight]}>
      {variant === 'home' ? (
        <View style={styles.homeRow}>
          <Pressable onPress={() => go('/more')} style={styles.homeIdentity}>
            <View style={styles.avatarWrap}>
              <View style={[styles.avatarRing, light && styles.avatarRingLight]}>
                <Text style={[styles.avatarText, light && styles.avatarTextLight]}>{initials}</Text>
              </View>
              <View style={[styles.levelChip, light && styles.levelChipLight]}>
                <Text style={[styles.levelText, light && styles.levelTextLight]} numberOfLines={1}>
                  {headerBadge(
                    user?.role,
                    accessLevel,
                    selfManaged ? (agencyName ?? 'Your agency') : null,
                  )}
                </Text>
              </View>
            </View>
            <View style={styles.homeCopy}>
              <Text style={[styles.hello, light && styles.helloLight]} numberOfLines={1}>
                {greetingForNow()}
              </Text>
              {name ? (
                <Text style={[styles.homeName, light && styles.homeNameLight]} numberOfLines={1}>
                  {name}
                </Text>
              ) : null}
              <Text style={[styles.date, light && styles.dateLight]} numberOfLines={1}>
                {formatLongDate()}
              </Text>
            </View>
          </Pressable>
          {actionRow}
        </View>
      ) : variant === 'workspace' ? (
        <View style={[styles.workspaceRow, light && styles.workspaceRowLight]}>
          {leadingIcon && title ? (
            <View style={styles.sectionBrand}>
              <Ionicons name={leadingIcon} size={20} color={light ? shell.greenDark : accent} />
              <Text style={[styles.sectionLabel, light && { color: shell.ink }]} numberOfLines={1}>
                {title}
              </Text>
            </View>
          ) : mark ? (
            <Image source={mark} style={styles.mark} resizeMode="contain" accessibilityLabel="CROSSUB" />
          ) : backHref ? (
            <BackLabelButton onPress={() => router.push(backHref as never)} />
          ) : (
            <View style={[styles.brandIconLg, light && styles.brandIconLight, light && styles.brandIconBar]}>
              <Ionicons name={light ? 'home' : 'clipboard'} size={16} color={accent} />
            </View>
          )}
          {leadingIcon && title ? null : mark ? (
            <View style={{ flex: 1 }} />
          ) : (
          <Text
            style={[
              styles.workspaceTitle,
              light && styles.workspaceTitleLight,
              light && styles.workspaceTitleBar,
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          )}
          {actionRow}
        </View>
      ) : (
        <>
          <View style={styles.defaultRow}>
            {backHref ? (
              <BackLabelButton onPress={() => router.push(backHref as never)} />
            ) : (
              <Pressable onPress={() => go('/')} style={styles.brand}>
                <View style={[styles.brandIcon, light && styles.brandIconLight]}>
                  <Ionicons name="clipboard" size={16} color={accent} />
                </View>
                <Text style={[styles.brandText, light && styles.brandTextLight]}>CROSSUB Inspector</Text>
              </Pressable>
            )}
            {actionRow}
          </View>
          {title ? (
            <View style={[styles.subtitleRow, light && styles.subtitleRowLight]}>
              <Text style={[styles.subtitle, light && styles.subtitleLight]} numberOfLines={1}>
                {title}
              </Text>
              {user ? (
                <Text style={[styles.userLine, light && styles.userLineLight]} numberOfLines={1}>
                  {name}
                </Text>
              ) : null}
            </View>
          ) : null}
        </>
      )}

      <Modal
        visible={moreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMoreOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setMoreOpen(false)} />
          <SafeAreaView edges={['top']} pointerEvents="box-none">
            <View style={[styles.menu, { maxHeight: menuMaxHeight }]}>
              <View style={styles.menuHead}>
                <Text style={styles.menuKicker}>Menu</Text>
                <Pressable
                  onPress={() => setMoreOpen(false)}
                  hitSlop={12}
                  accessibilityLabel="Close menu"
                >
                  <Ionicons name="close" size={20} color={colors.muted} />
                </Pressable>
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.menuScroll}
              >
                {MORE_NAV_SECTIONS.map((section) => {
                  const items = moreNav.filter((item) => item.section === section.id);
                  if (items.length === 0) return null;
                  return (
                    <View key={section.id} style={styles.menuSection}>
                      <Text style={styles.menuSectionTitle}>{section.title}</Text>
                      {items.map((item) => (
                        <Pressable
                          key={`${item.href}-${item.label}`}
                          onPress={() => go(item.href)}
                          style={({ pressed }) => [
                            styles.menuItem,
                            pressed && styles.menuItemPressed,
                          ]}
                        >
                          <View style={styles.menuIcon}>
                            <Ionicons name={item.icon} size={18} color={colors.primary} />
                          </View>
                          <View style={styles.menuCopy}>
                            <Text style={styles.menuItemText}>{item.label}</Text>
                            <Text style={styles.menuItemSub} numberOfLines={1}>
                              {item.subtitle}
                            </Text>
                          </View>
                          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                        </Pressable>
                      ))}
                    </View>
                  );
                })}
              </ScrollView>
              <Pressable
                onPress={() => {
                  setMoreOpen(false);
                  void logout();
                }}
                style={styles.signOutBtn}
              >
                <Ionicons name="log-out-outline" size={18} color={colors.destructive} />
                <Text style={styles.signOut}>Sign out</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    zIndex: 40,
  },
  homeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  homeIdentity: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarWrap: {
    width: 56,
    height: 64,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  avatarRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.secondary,
    borderWidth: 2,
    borderColor: 'rgba(0,212,164,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primary, fontSize: 15, fontWeight: '700', letterSpacing: 0.4 },
  levelChip: {
    position: 'absolute',
    bottom: 0,
    minWidth: 54,
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  levelText: { color: colors.primary, fontSize: 10, fontWeight: '700' },
  homeCopy: { flex: 1, minWidth: 0, justifyContent: 'center' },
  hello: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  homeName: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 1 },
  date: { color: colors.muted, fontSize: 13, marginTop: 2 },
  workspaceRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
  },
  workspaceRowLight: { height: 57, paddingHorizontal: 18, gap: 9 },
  workspaceTitle: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600' },
  workspaceTitleBar: { fontSize: 13, fontWeight: '700' },
  brandIconBar: { width: 31, height: 31, borderRadius: 10 },
  mark: { width: 32, height: 32 },
  sectionBrand: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionLabel: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  defaultRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(0,212,164,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandIconLg: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(0,212,164,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  subtitleRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  subtitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  userLine: { color: colors.muted, fontSize: 12, marginTop: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 0 },
  actionsBar: { gap: 13 },
  homeActions: { alignSelf: 'flex-start', marginTop: 6 },
  receiving: {
    height: 32,
    maxWidth: 108,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
  },
  receivingOn: {
    borderColor: 'rgba(16,185,129,0.5)',
    backgroundColor: 'rgba(16,185,129,0.15)',
  },
  receivingOff: {
    borderColor: 'rgba(239,68,68,0.5)',
    backgroundColor: 'rgba(239,68,68,0.15)',
  },
  receivingText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  receivingTextOn: { color: '#6ee7b7' },
  receivingTextOff: { color: '#fca5a5' },
  receivingOnLight: { borderColor: '#bee6d5', backgroundColor: shell.greenSoft },
  receivingOffLight: { borderColor: '#f0d0d2', backgroundColor: shell.redSoft },
  receivingTextOnLight: { color: shell.greenDark },
  receivingTextOffLight: { color: shell.red },
  safeLight: { backgroundColor: shell.white, borderBottomColor: shell.line },
  avatarRingLight: { backgroundColor: shell.greenSoft, borderColor: '#bee6d5' },
  avatarTextLight: { color: shell.greenDark },
  levelChipLight: { backgroundColor: shell.white, borderColor: shell.green },
  levelTextLight: { color: shell.greenDark },
  helloLight: { color: shell.muted },
  homeNameLight: { color: shell.ink },
  dateLight: { color: shell.muted },
  workspaceTitleLight: { color: shell.ink },
  brandIconLight: { backgroundColor: shell.greenSoft },
  brandTextLight: { color: shell.ink },
  subtitleRowLight: { borderTopColor: shell.line },
  subtitleLight: { color: shell.ink },
  userLineLight: { color: shell.muted },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  iconBtnBar: { width: 25, height: 25, padding: 4 },
  messageBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.destructive,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  messageBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  notifDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.destructive,
  },
  barDot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e45c62',
  },
  modalRoot: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  menu: {
    marginTop: 8,
    marginHorizontal: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    overflow: 'hidden',
  },
  menuHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  menuKicker: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  menuScroll: { paddingBottom: 8 },
  menuSection: { paddingHorizontal: 8, paddingBottom: 6 },
  menuSectionTitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  menuItemPressed: { backgroundColor: colors.secondary },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(0,212,164,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: { flex: 1, minWidth: 0 },
  menuItemText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  menuItemSub: { color: colors.muted, fontSize: 11, marginTop: 1 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  signOut: { color: colors.destructive, fontSize: 14, fontWeight: '600' },
});
