import { Stack, Redirect } from 'expo-router';
import { useSession } from '../../auth/session';
export default function ProviderLayout() { const {user}=useSession(); if(user&&user.role!=='provider')return <Redirect href="/(customer)/(tabs)"/>; return <Stack screenOptions={{headerTintColor:'#176b52',headerTitleStyle:{fontWeight:'700'}}}><Stack.Screen name="(tabs)" options={{headerShown:false}}/><Stack.Screen name="requests/[requestId]" options={{title:'Request details'}}/></Stack>; }
