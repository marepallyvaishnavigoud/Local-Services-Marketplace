import { useState } from 'react';
import { Link, router } from 'expo-router';
import { Text } from 'react-native';
import { useSession } from '../../auth/session';
import { Button, Card, Field, Notice, Page, Title, colors } from '../../components/ui';
import { errorMessage } from '../../api/client';

export default function LoginScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      const user = await signIn({ email: email.trim(), password });
      router.replace(user.role === 'provider' ? '/(provider)/(tabs)' : '/(customer)/(tabs)');
    } catch (e) {
      setError(errorMessage(e, 'Could not sign in'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page style={{ justifyContent: 'center' }}>
      <Title eyebrow="Local Services" subtitle="Find trusted help nearby, or manage the services you provide.">
        Welcome back
      </Title>
      <Card>
        <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
        <Field label="Password" value={password} onChangeText={setPassword} placeholder="Your password" secureTextEntry />
        <Notice>{error}</Notice>
        <Button title={busy ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={busy || !email || !password} />
        <Text style={{ textAlign: 'center', color: colors.muted }}>
          New to the marketplace?{' '}
          <Link href="/register" style={{ color: colors.forest, fontWeight: '700' }}>Create account</Link>
        </Text>
      </Card>
    </Page>
  );
}
