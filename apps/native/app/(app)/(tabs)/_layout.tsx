import Ionicons from '@expo/vector-icons/Ionicons';
import { TabRouter, createStandardRouterNavigator, type NavigatorContentProps } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { useAccount } from '@/src/account/account-context';
import { useInspections } from '@/src/inspections/inspections-context';
import { inspectorLevelAllows } from '@/src/lib/inspector-access-level';
import { shell } from '@/src/theme';

const TAB_BAR_HEIGHT = 62;
const PAGE_SPRING = { damping: 26, stiffness: 280, mass: 0.7, overshootClamping: true } as const;

const LABEL: Record<string, string> = {
  index: 'Home',
  pool: 'Task Pool',
  inspect: 'Inspections',
  tribunal: 'Tribunal',
  more: 'Profile',
};

function iconName(name: string, focused: boolean): keyof typeof Ionicons.glyphMap {
  if (name === 'index') return focused ? 'home' : 'home-outline';
  if (name === 'pool') return focused ? 'grid' : 'grid-outline';
  if (name === 'inspect') return focused ? 'reader' : 'reader-outline';
  if (name === 'tribunal') return focused ? 'scale' : 'scale-outline';
  return focused ? 'person' : 'person-outline';
}

function visibleTabs(showPool: boolean, showTribunal: boolean): string[] {
  return [
    'index',
    ...(showPool ? ['pool'] : []),
    'inspect',
    ...(showTribunal ? ['tribunal'] : []),
    'more',
  ];
}

function PagerContent({
  state,
  descriptors,
  actions,
  preload,
}: NavigatorContentProps<
  { title?: string },
  Record<string, never>,
  object,
  { preload: (name: string) => void }
>) {
  const { pool } = useInspections();
  const { accessLevel, selfManaged, registrationResolved } = useAccount();
  const showTribunal =
    registrationResolved && !selfManaged && inspectorLevelAllows(accessLevel, 'tribunal');
  const showPool = registrationResolved && !selfManaged;
  const order = useMemo(() => visibleTabs(showPool, showTribunal), [showPool, showTribunal]);
  const insets = useSafeAreaInsets();
  const tabPad = insets.bottom;
  const focusedName = state.routes[state.index]?.name ?? 'index';
  const visualIndex = Math.max(0, order.indexOf(focusedName));
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const shown = useRef(visualIndex);
  const dragging = useRef(false);
  const pages = order
    .map((name) => state.routes.find((route) => route.name === name))
    .filter((route) => route != null);
  const pagesRef = useRef(pages);
  const actionsRef = useRef(actions);
  pagesRef.current = pages;
  actionsRef.current = actions;
  const offset = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const widthSv = useSharedValue(0);
  const countSv = useSharedValue(pages.length);
  const placed = useRef(false);

  useEffect(() => {
    widthSv.value = frame.width;
    countSv.value = Math.max(pages.length, 1);
  }, [countSv, frame.width, pages.length, widthSv]);

  useEffect(() => {
    for (const name of order) {
      const route = state.routes.find((item) => item.name === name);
      if (!route || route.key === name) preload(name);
    }
  }, [order, preload, state.routes]);

  useEffect(() => {
    if (!registrationResolved) return;
    if (focusedName !== 'index' && !order.includes(focusedName)) {
      actions.navigate('index');
    }
  }, [actions, focusedName, order, registrationResolved]);

  useEffect(() => {
    if (!frame.width || dragging.current) return;
    const target = -visualIndex * frame.width;
    if (!placed.current) {
      offset.value = target;
      placed.current = true;
      shown.current = visualIndex;
      return;
    }
    if (visualIndex === shown.current) return;
    shown.current = visualIndex;
    offset.value = withSpring(target, PAGE_SPRING);
  }, [visualIndex, frame.width, offset]);

  const settle = useCallback((next: number) => {
    dragging.current = false;
    const route = pagesRef.current[next];
    if (!route || next === shown.current) return;
    shown.current = next;
    actionsRef.current.navigate(route.name, route.params);
  }, []);

  const markDragging = useCallback(() => {
    dragging.current = true;
  }, []);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-18, 18])
        .failOffsetY([-14, 14])
        .onStart(() => {
          dragStart.value = offset.value;
          runOnJS(markDragging)();
        })
        .onUpdate((event) => {
          const width = widthSv.value;
          const count = countSv.value;
          if (!width || count < 2) return;
          const min = -((count - 1) * width);
          offset.value = Math.min(0, Math.max(min, dragStart.value + event.translationX));
        })
        .onEnd((event) => {
          const width = widthSv.value;
          const count = countSv.value;
          if (!width || count < 2) {
            runOnJS(settle)(0);
            return;
          }
          const projected = offset.value + event.velocityX * 0.18;
          const next = Math.max(0, Math.min(count - 1, Math.round(-projected / width)));
          offset.value = withSpring(-next * width, PAGE_SPRING);
          runOnJS(settle)(next);
        }),
    [countSv, dragStart, markDragging, offset, settle, widthSv],
  );

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <View style={styles.root}>
      <View
        style={styles.pages}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          if (!placed.current && width > 0) {
            offset.value = -visualIndex * width;
            placed.current = true;
            shown.current = visualIndex;
          }
          setFrame((current) =>
            current.width === width && current.height === height ? current : { width, height },
          );
        }}
      >
        {frame.width > 0 && frame.height > 0 ? (
          <GestureDetector gesture={pan}>
            <Animated.View
              style={[{ flexDirection: 'row', width: frame.width * pages.length, height: frame.height }, rowStyle]}
            >
              {pages.map((route) => (
                <View key={route.key} style={{ width: frame.width, height: frame.height }}>
                  {descriptors[route.key]?.render()}
                </View>
              ))}
            </Animated.View>
          </GestureDetector>
        ) : null}
      </View>
      <View
        style={[
          styles.bar,
          { height: TAB_BAR_HEIGHT + tabPad, paddingBottom: tabPad },
        ]}
      >
        {pages.map((route) => {
          const focused = route.name === focusedName;
          const color = focused ? shell.greenDark : '#87938e';
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              onPress={() => {
                if (!focused) actions.navigate(route.name, route.params);
              }}
              style={styles.item}
            >
              <View>
                <Ionicons name={iconName(route.name, focused)} color={color} size={17} />
                {route.name === 'pool' && pool.length > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{pool.length > 9 ? '9+' : pool.length}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.label, focused && styles.labelOn]}>{LABEL[route.name] ?? route.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const SwipeTabs = createStandardRouterNavigator(PagerContent, TabRouter, {
  processDescriptors: (descriptors, state, describe) => {
    const missing = state.routeNames.filter((name) => !state.routes.some((route) => route.name === name));
    if (missing.length === 0) return descriptors;
    return {
      ...descriptors,
      ...Object.fromEntries(missing.map((name) => [name, describe({ key: undefined, name })])),
    };
  },
  processState: (state, descriptors) => {
    const missing = state.routeNames.some((name) => !state.routes.some((route) => route.name === name));
    if (!missing) return state;
    const focusedKey = state.routes[state.index]?.key;
    const routes = state.routeNames.map((name) => {
      const existing = state.routes.find((route) => route.name === name);
      if (existing) return existing;
      return { ...descriptors[name]?.route, key: name, name };
    });
    return { ...state, routes, index: Math.max(0, routes.findIndex((route) => route.key === focusedKey)) };
  },
  createProps: ({ dispatch }) => ({
    preload: (name: string) => dispatch({ type: 'PRELOAD', payload: { name } }),
  }),
});

export default function TabsLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <SwipeTabs>
        <SwipeTabs.Screen name="index" options={{ title: 'Home' }} />
        <SwipeTabs.Screen name="pool" options={{ title: 'Task Pool' }} />
        <SwipeTabs.Screen name="inspect" options={{ title: 'Inspections' }} />
        <SwipeTabs.Screen name="tribunal" options={{ title: 'Tribunal' }} />
        <SwipeTabs.Screen name="more" options={{ title: 'Profile' }} />
      </SwipeTabs>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: shell.white },
  pages: { flex: 1, overflow: 'hidden', backgroundColor: shell.white },
  bar: {
    flexDirection: 'row',
    backgroundColor: shell.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: shell.line,
    paddingTop: 3,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  label: { color: '#87938e', fontSize: 9, fontWeight: '600' },
  labelOn: { color: shell.greenDark, fontWeight: '800' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: shell.green,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 8, fontWeight: '700' },
});
