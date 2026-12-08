import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AuthProvider, useAuth } from '@/auth/auth-context';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Accent, Colors, Danger } from '@/constants/theme';

// Navigation (headers, stack backgrounds) using the app palette.
function navigationTheme(scheme: 'light' | 'dark') {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme];
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: Accent.background,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: Danger.background,
    },
  };
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={navigationTheme(colorScheme === 'dark' ? 'dark' : 'light')}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { status, user } = useAuth();
  if (status === 'loading') return null; // the splash overlay covers this

  const signedIn = status === 'signedIn';
  const ready = signedIn && !user?.mustChangePassword;

  // Only screens whose guard is true can be reached; anything else redirects
  // to the first available screen. Invited users with a temporary password
  // can only reach change-password until they set their own.
  return (
    <Stack>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="two-factor" options={{ title: 'Two-factor authentication' }} />
        <Stack.Screen name="patient/new" options={{ title: 'New Patient' }} />
        <Stack.Screen name="patient/[id]/edit" options={{ title: 'Edit Patient' }} />
        <Stack.Screen name="patient/[id]/contacts/new" options={{ title: 'Add Emergency Contact' }} />
        <Stack.Screen name="patient/[id]/contacts/[contactId]" options={{ title: 'Edit Emergency Contact' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="change-password" options={{ title: 'Change password' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
