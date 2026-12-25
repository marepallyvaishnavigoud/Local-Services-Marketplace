import { Stack, Redirect } from 'expo-router';
import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { SessionProvider, useSession } from '../auth/session';
import { Loading } from '../components/ui';
SplashScreen.preventAutoHideAsync().catch(() => {});
function RootRoutes() {
 const { user, loading } = useSession();
 useEffect(() => { if (!loading) SplashScreen.hideAsync().catch(() => {}); }, [loading]);
 if (loading) return <Loading />;
 if (!user) return <Redirect href="/(auth)/login" />;
 return <Stack screenOptions={{ headerBackTitle: 'Back', headerTintColor: '#176b52', headerTitleStyle: { fontWeight: '700' } }}><Stack.Screen name="(customer)" options={{ headerShown: false }} /><Stack.Screen name="(provider)" options={{ headerShown: false }} /><Stack.Screen name="(auth)" options={{ headerShown: false }} /></Stack>;
}
export default function RootLayout() { return <SessionProvider><RootRoutes /></SessionProvider>; }
