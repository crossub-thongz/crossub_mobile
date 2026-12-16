import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider } from '@/src/auth/auth-context';
import { AuthGate } from '@/src/auth/auth-gate';
import { OfflineProvider } from '@/src/offline/offline-context';
import { AppErrorBoundary } from '@/src/ui/app-error-boundary';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppErrorBoundary>
        <AuthProvider>
          <OfflineProvider>
            <AuthGate />
          </OfflineProvider>
        </AuthProvider>
      </AppErrorBoundary>
    </GestureHandlerRootView>
  );
}
