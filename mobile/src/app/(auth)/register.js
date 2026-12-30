import { useState } from 'react';
import { Link, router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useSession } from '../../auth/session';
import { Button, Card, Field, Notice, Page, Title, colors } from '../../components/ui';
import { errorMessage } from '../../api/client';

export default function RegisterScreen() {
  const { signUp } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      const user = await signUp({ name: name.trim(), email: email.trim(), password, role });
      router.replace(user.role === 'provider' ? '/(provider)/(tabs)' : '/(customer)/(tabs)');
    } catch (e) {
      setError(errorMessage(e, 'Could not create account'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page>
      <Title eyebrow="Get started" subtitle="Create a customer account to book services, or a provider account to manage your business.">
        Create account
      </Title>
      <Card>
        <Field label="Full name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
        <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
        <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />
        <Text style={{ fontWeight: '700', color: colors.ink }}>I want to</Text>
        <Pressable onPress={() => setRole('customer')}>
          <Text style={{ color: role === 'customer' ? colors.forest : colors.muted, fontWeight: '700' }}>◉  Find local services</Text>
        </Pressable>
        <Pressable onPress={() => setRole('provider')}>
          <Text style={{ color: role === 'provider' ? colors.forest : colors.muted, fontWeight: '700' }}>◉  Offer professional services</Text>
        </Pressable>
        <Notice>{error}</Notice>
        <Button title={busy ? 'Creating…' : 'Create account'} onPress={submit} disabled={busy || !name || !email || password.length < 8} />
        <Text style={{ textAlign: 'center', color: colors.muted }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: colors.forest, fontWeight: '700' }}>Sign in</Link>
        </Text>
      </Card>
    </Page>
  );
}
