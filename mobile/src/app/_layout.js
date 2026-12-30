import { Stack, Redirect, usePathname } from 'expo-router';
import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { SessionProvider, useSession } from '../auth/session';
import { Loading } from '../components/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootRoutes() {
  const { user, loading } = useSession();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync().catch(() => {});
  }, [loading]);

  if (loading) return <Loading />;

  // Already on an auth screen — render the stack without redirecting.
  const onAuthScreen = pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/(auth)');

  if (!user && !onAuthScreen) return <Redirect href="/login" />;

  return (
    <Stack screenOptions={{ headerBackTitle: 'Back', headerTintColor: '#176b52', headerTitleStyle: { fontWeight: '700' } }}>
      <Stack.Screen name="(customer)" options={{ headerShown: false }} />
      <Stack.Screen name="(provider)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return <SessionProvider><RootRoutes /></SessionProvider>;
}
