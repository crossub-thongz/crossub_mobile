import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '@/src/account/account-context';
import { useInspections } from '@/src/inspections/inspections-context';
import { inspectorLevelAllows } from '@/src/lib/inspector-access-level';
import { shell } from '@/src/theme';

const TAB_BAR_HEIGHT = 62;

export default function TabsLayout() {
  const { pool } = useInspections();
  const { accessLevel, selfManaged, registrationResolved } = useAccount();
  const showTribunal =
    registrationResolved && !selfManaged && inspectorLevelAllows(accessLevel, 'tribunal');
  const showPool = registrationResolved && !selfManaged;
  const insets = useSafeAreaInsets();
  const tabBarPadding = insets.bottom;

  return (
    <>
    <StatusBar style="dark" />
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: shell.white,
          borderTopColor: shell.line,
          height: TAB_BAR_HEIGHT + tabBarPadding,
          paddingTop: 3,
          paddingBottom: tabBarPadding,
        },
        tabBarActiveTintColor: shell.greenDark,
        tabBarInactiveTintColor: '#87938e',
        tabBarLabel: ({ focused, color, children }) => (
          <Text
            style={{
              color: typeof color === 'string' ? color : shell.greenDark,
              fontSize: 9,
              fontWeight: focused ? '800' : '600',
            }}
          >
            {children}
          </Text>
        ),
        tabBarBadgeStyle: {
          backgroundColor: shell.green,
          color: '#fff',
          fontSize: 8,
          minWidth: 16,
          height: 16,
          lineHeight: 16,
        },
        sceneStyle: { backgroundColor: shell.white },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} color={typeof color === 'string' ? color : '#87938e'} size={17} />
          ),
        }}
      />
      <Tabs.Screen
        name="pool"
        options={{
          href: showPool ? undefined : null,
          title: 'Task Pool',
          tabBarBadge: pool.length > 0 ? pool.length : undefined,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} color={typeof color === 'string' ? color : '#87938e'} size={17} />
          ),
        }}
      />
      <Tabs.Screen
        name="inspect"
        options={{
          title: 'Inspections',
          tabBarAccessibilityLabel: 'Inspections',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'reader' : 'reader-outline'} color={typeof color === 'string' ? color : '#87938e'} size={17} />
          ),
        }}
      />
      <Tabs.Screen
        name="tribunal"
        options={{
          href: showTribunal ? undefined : null,
          title: 'Tribunal',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'scale' : 'scale-outline'} color={typeof color === 'string' ? color : '#87938e'} size={17} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              color={typeof color === 'string' ? color : '#87938e'}
              size={17}
            />
          ),
        }}
      />
    </Tabs>
    </>
  );
}
