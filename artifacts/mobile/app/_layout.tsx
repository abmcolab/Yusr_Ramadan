import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LaunchVideoScreen } from '@/components/LaunchVideoScreen';
import { AppProvider } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';

// Prevent the splash screen from auto-hiding before initialization completes.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const colors = useColors();

  return (
    <Stack
      screenOptions={{
        headerBackTitle: 'Back',
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.foreground,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="settings"
        options={{ title: STRINGS.settings.title }}
      />
      <Stack.Screen
        name="reminders"
        options={{ title: STRINGS.reminders.title }}
      />
      <Stack.Screen
        name="qibla"
        options={{ title: STRINGS.qibla.title }}
      />
      <Stack.Screen
        name="qada"
        options={{ title: STRINGS.qada.title }}
      />
      <Stack.Screen
        name="charity"
        options={{ title: STRINGS.charity.title }}
      />
      <Stack.Screen
        name="paywall"
        options={{ title: STRINGS.premium.title }}
      />
      <Stack.Screen
        name="meal-planner"
        options={{ title: STRINGS.mealPlanner.title }}
      />
      <Stack.Screen
        name="halal-check"
        options={{ title: STRINGS.halalCheck.title }}
      />
      <Stack.Screen
        name="family"
        options={{ title: STRINGS.family.title }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  // System fonts only (no custom font files bundled) while preserving SplashScreen gating
  const [fontsLoaded, fontError] = useFonts({});
  const [showLaunchVideo, setShowLaunchVideo] = useState(true);
  const dismissLaunchVideo = useCallback(() => setShowLaunchVideo(false), []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AppProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <KeyboardProvider>
                <View style={{ flex: 1 }}>
                  <RootLayoutNav />
                  {showLaunchVideo && (
                    <LaunchVideoScreen onComplete={dismissLaunchVideo} />
                  )}
                </View>
              </KeyboardProvider>
            </GestureHandlerRootView>
          </AppProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
