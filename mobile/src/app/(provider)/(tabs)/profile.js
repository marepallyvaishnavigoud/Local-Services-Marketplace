import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { useSession } from '../../../auth/session';
import { providerApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import {
  Avatar, Badge, Button, Card, colors, Divider,
  Field, Loading, Notice, Page, Row, Title,
} from '../../../components/ui';

export default function ProviderProfile() {
  const { signOut } = useSession();
  const [profile, setProfile] = useState(null);
  const [exists, setExists] = useState(true);
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [areas, setAreas] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([providerApi.profile(), providerApi.categories()]);
      setProfile(p.profile);
      setName(p.profile.business_name || '');
      setDescription(p.profile.description || '');
      setAreas((p.profile.service_areas || []).join(', '));
      setPrice(p.profile.indicative_price == null ? '' : String(p.profile.indicative_price));
      setCategories(c.categories || []);
      setSelected(c.selected_category_ids || []);
    } catch (e) {
      setExists(false);
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function toggle(id) {
    setSelected(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]);
  }

  async function save() {
    setBusy(true); setError(''); setMessage('');
    try {
      const priceValue = price.trim() === '' ? null : Number(price);
      if (priceValue !== null && (!Number.isFinite(priceValue) || priceValue < 0))
        throw new Error('Price must be a non-negative number.');
      const data = {
        business_name: name.trim(), description: description.trim(),
        service_areas: areas.split(',').map(x => x.trim()).filter(Boolean),
        indicative_price: priceValue, is_available: profile?.is_available ?? true,
      };
      await providerApi.saveProfile(data, exists);
      await providerApi.saveCategories(selected);
      setExists(true);
      setMessage('Profile saved successfully.');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailability() {
    try {
      const result = await providerApi.availability(!profile.is_available);
      setProfile(p => ({ ...p, is_available: result.is_available }));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (loading && !profile) return <Loading fullscreen />;

  return (
    <Page>
      <Title eyebrow="Your business">Profile & Settings</Title>

      {/* Profile header */}
      <Card style={ps.profileHeader}>
        <Row>
          <Avatar name={name || 'P'} size={60} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={ps.profileName}>{name || 'Your Business'}</Text>
            <Badge tone={profile?.is_available ? 'good' : 'bad'}>
              {profile?.is_available ? '● Available' : '● Unavailable'}
            </Badge>
          </View>
        </Row>
        <Divider />
        <Button
          title={profile?.is_available ? 'Pause Availability' : 'Go Available'}
          variant={profile?.is_available ? 'outline' : 'primary'}
          compact
          onPress={toggleAvailability}
          disabled={!profile}
        />
      </Card>

      {/* Business details */}
      <View style={ps.section}>
        <Text style={ps.sectionHead}>Business Details</Text>
        <Field label="Business Name" value={name} onChangeText={setName} placeholder="Your business name" />
        <Field
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Describe your services and experience"
          multiline
        />
      </View>

      {/* Service info */}
      <View style={ps.section}>
        <Text style={ps.sectionHead}>Service Information</Text>
        <Field
          label="Service Areas"
          value={areas}
          onChangeText={setAreas}
          placeholder="Hyderabad, Secunderabad"
          hint="Separate multiple areas with commas"
        />
        <Field
          label="Indicative Price (₹)"
          value={price}
          onChangeText={setPrice}
          placeholder="500"
          keyboardType="decimal-pad"
          hint="Leave blank to show 'Price on request'"
        />
      </View>

      {/* Categories */}
      <View style={ps.section}>
        <Text style={ps.sectionHead}>Services Offered</Text>
        <View style={ps.catGrid}>
          {categories.map(c => {
            const active = selected.includes(c.id);
            return (
              <Pressable
                key={c.id}
                onPress={() => toggle(c.id)}
                style={[ps.catChip, active && ps.catChipActive]}
              >
                <Text style={[ps.catChipText, active && ps.catChipTextActive]}>{c.name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Notice>{error}</Notice>
      <Notice tone="good">{message}</Notice>

      <Button
        title={busy ? 'Saving…' : 'Save Profile'}
        onPress={save}
        disabled={busy || !name.trim()}
      />
      <Button title="Sign Out" variant="outline" onPress={signOut} />
    </Page>
  );
}

const ps = StyleSheet.create({
  profileHeader: { gap: 12 },
  profileName: { fontSize: 18, fontWeight: '800', color: colors.ink },
  section: { gap: 12 },
  sectionHead: { fontSize: 15, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
  },
  catChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  catChipText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  catChipTextActive: { color: colors.primary },
});
