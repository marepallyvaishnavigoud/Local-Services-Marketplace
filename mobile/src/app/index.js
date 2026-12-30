import { Redirect } from 'expo-router';
import { useSession } from '../auth/session';

export default function Index() {
  const { user, loading } = useSession();
  if (loading) return null;
  if (!user) return <Redirect href="/login" />;
  return <Redirect href={user.role === 'provider' ? '/(provider)/(tabs)' : '/(customer)/(tabs)'} />;
}
