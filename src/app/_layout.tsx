import { useEffect, useState } from 'react';
import { LogBox, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useFonts,
  BarlowCondensed_500Medium,
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
} from '@expo-google-fonts/barlow-condensed';
import i18n from '@/lib/i18n';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';
import { BirthdaysProvider, useBirthdays } from '@/context/BirthdaysContext';
import { NotificationSync } from '@/components/NotificationSync';
import { NotificationResponseSync } from '@/components/NotificationResponseSync';
import { WidgetSync } from '@/widget/WidgetSync';
import { UndoProvider } from '@/context/UndoContext';
import { UndoSnackbar } from '@/components/UndoSnackbar';
import { AppErrorBoundary } from '@/components/AppErrorBoundary';
import { HeldNotice } from '@/components/HeldNotice';

LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  'expo-notifications: Push notifications',
]);

SplashScreen.preventAutoHideAsync();

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      // No badge: nothing in this app is ever "unread" or overdue.
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function Navigation() {
  const { c } = useTheme();
  const { loading } = useBirthdays();

  // The splash stays up until the list has been read from the phone, so the
  // first frame is the real home screen rather than a flash of the empty one.
  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return <View style={{ flex: 1, backgroundColor: c.bg }} />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.bg },
        animation: 'default',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="settings/index" />
      <Stack.Screen name="settings/backup" />
      <Stack.Screen name="settings/privacy" />
      <Stack.Screen
        name="birthday/new"
        options={{ presentation: 'modal', animation: Platform.OS === 'android' ? 'slide_from_bottom' : 'default' }}
      />
      <Stack.Screen
        name="birthday/[id]"
        options={{ presentation: 'modal', animation: Platform.OS === 'android' ? 'slide_from_bottom' : 'default' }}
      />
    </Stack>
  );
}

function ThemedApp() {
  const { c, mode } = useTheme();
  const insets = useSafeAreaInsets();
  // Some strings come from util funcs that read i18n.t at compute time and
  // aren't subscribed to language changes, so they stay stale until a remount.
  // Remount the screen subtree on language change (data providers stay intact).
  const [lang, setLang] = useState(i18n.language);
  useEffect(() => {
    const onChange = (lng: string) => setLang(lng);
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <NotificationSync />
      <NotificationResponseSync />
      <WidgetSync />
      <Navigation key={lang} />
      <HeldNotice />
      <UndoSnackbar />

      {/* Android draws edge to edge from SDK 54 on, so the system navigation
          bar is transparent and content scrolls underneath it. A strip in the
          screen colour sits over that area so the bar reads as part of the
          page. Screens clear it through their own bottom inset. */}
      {Platform.OS === 'android' && insets.bottom > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: insets.bottom,
            backgroundColor: c.bg,
          }}
        />
      )}
    </GestureHandlerRootView>
  );
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BarlowCondensed_500Medium,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
  });

  useEffect(() => {
    async function prepareNotifications() {
      if (Platform.OS === 'web') return;
      try {
        // Android 8+ ignores importance/sound unless a channel exists; without
        // one, scheduled reminders land on a silent default channel. Create it
        // before requesting permission so the very first notification uses it.
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('reminders', {
            name: i18n.t('notif_channel'),
            importance: Notifications.AndroidImportance.HIGH,
            lightColor: '#D7312E',
          });
        }
        const { status } = await Notifications.getPermissionsAsync();
        if (status !== 'granted') {
          await Notifications.requestPermissionsAsync();
        }
      } catch (e) {
        console.warn('Could not request notification permissions', e);
      }
    }
    prepareNotifications();
  }, []);

  useEffect(() => {
    AsyncStorage.getItem('app_language').then((lang) => {
      if (lang) i18n.changeLanguage(lang);
    });
  }, []);

  // A font that fails to load falls back to the system face; that is no
  // reason to keep the app closed.
  if (!fontsLoaded && !fontError) return null;

  return (
    // Outside the providers, so a crash in any of them is caught too.
    <AppErrorBoundary>
      <ThemeProvider>
        <UndoProvider>
          <BirthdaysProvider>
            <ThemedApp />
          </BirthdaysProvider>
        </UndoProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}

export default RootLayout;
