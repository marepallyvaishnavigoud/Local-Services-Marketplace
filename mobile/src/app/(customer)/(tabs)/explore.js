import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { customerApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Badge, Card, colors, Empty, Loading, Notice, Page, Row, ServiceImage, Stars, Title } from '../../../components/ui';
import { getServiceVisual } from '../../../components/serviceImages';

function ProviderCard({ p, onPress }) {
  return (
    <Card onPress={onPress} elevated style={ex.provCard}>
      <ServiceImage {...getServiceVisual(p.categories?.[0]?.name)} style={ex.cover} />
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={ex.provAvatar}>
          <Text style={ex.provAvatarText}>{(p.business_name || 'P')[0].toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={ex.provName}>{p.business_name}</Text>
          <Stars value={p.average_rating || 0} size="sm" />
          {p.description ? <Text style={ex.provDesc} numberOfLines={2}>{p.description}</Text> : null}
        </View>
        <Badge tone="good" size="sm">Available</Badge>
      </Row>
      <Row style={{ flexWrap: 'wrap', justifyContent: 'flex-start', gap: 6 }}>
        {(p.categories || []).slice(0, 3).map(c => (
          <View key={c.id} style={ex.catTag}>
            <Text style={ex.catTagText}>{c.name}</Text>
          </View>
        ))}
      </Row>
      <Row>
        <Text style={ex.provMeta}>📍 {(p.service_areas || []).slice(0, 2).join(', ') || 'Various areas'}</Text>
        <Text style={ex.provPrice}>
          {p.indicative_price == null ? 'Price on request' : `From ₹${p.indicative_price}`}
        </Text>
      </Row>
    </Card>
  );
}

export default function ExploreScreen() {
  const params = useLocalSearchParams();
  const [search, setSearch] = useState(String(params.search || ''));
  const [location, setLocation] = useState('');
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState(params.category_id || '');
  const [providers, setProviders] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    customerApi.categories()
      .then(r => setCategories(r.categories || []))
      .catch(e => setError(errorMessage(e)));
  }, []);

  async function find() {
    setBusy(true); setError('');
    try {
      const result = await customerApi.providers({
        search: search || undefined,
        location: location || undefined,
        category_id: categoryId || undefined,
        availability: 'available',
      });
      setProviders(result.providers || []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    customerApi.providers({ search: String(params.search || '') || undefined, category_id: categoryId || undefined, availability: 'available' })
      .then(r => setProviders(r.providers || []))
      .catch(e => setError(errorMessage(e)));
  }, [categoryId, params.search]);

  return (
    <Page>
      <Title eyebrow="Discover nearby" subtitle="Compare local pros and find the right fit for your home.">Explore services</Title>
      {/* Search bar */}
      <View style={ex.searchBox}>
        <Text style={ex.searchIcon}>🔍</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by service or business name…"
          placeholderTextColor={colors.mutedLight}
          style={ex.searchInput}
          onSubmitEditing={find}
          returnKeyType="search"
        />
      </View>
      <View style={ex.searchBox}>
        <Text style={ex.searchIcon}>📍</Text>
        <TextInput
          value={location}
          onChangeText={setLocation}
          placeholder="Filter by area…"
          placeholderTextColor={colors.mutedLight}
          style={ex.searchInput}
          onSubmitEditing={find}
          returnKeyType="search"
        />
      </View>
      <Pressable onPress={find} style={({ pressed }) => [ex.searchBtn, pressed && { opacity: 0.85 }]}>
        <Text style={ex.searchBtnText}>{busy ? 'Searching…' : '🔍  Search Providers'}</Text>
      </Pressable>

      {/* Category chips */}
      <View style={ex.chipsWrap}>
        <Pressable onPress={() => setCategoryId('')} style={[ex.chip, !categoryId && ex.chipActive]}>
          <Text style={[ex.chipText, !categoryId && ex.chipTextActive]}>All</Text>
        </Pressable>
        {categories.map(c => (
          <Pressable key={c.id} onPress={() => setCategoryId(c.id)} style={[ex.chip, categoryId === c.id && ex.chipActive]}>
            <Text style={[ex.chipText, categoryId === c.id && ex.chipTextActive]}>{c.name}</Text>
          </Pressable>
        ))}
      </View>

      <Notice>{error}</Notice>

      {/* Results */}
      <Text style={ex.resultsHead}>{providers.length} Provider{providers.length !== 1 ? 's' : ''} Found</Text>

      {busy ? <Loading /> : providers.length === 0 ? (
        <Empty icon="🔍" title="No providers found" body="Try adjusting your search or category filter." />
      ) : (
        providers.map(p => (
          <ProviderCard
            key={p.provider_id}
            p={p}
            onPress={() => router.push(`/(customer)/provider/${p.provider_id}`)}
          />
        ))
      )}
    </Page>
  );
}

const ex = StyleSheet.create({
  cover: { height: 150, borderRadius: 12, marginBottom: 2 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.surface, borderRadius: 14,
    borderWidth: 1.5, borderColor: colors.border,
    paddingHorizontal: 14, paddingVertical: 4,
  },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink, paddingVertical: 11 },
  searchBtn: {
    backgroundColor: colors.primary, borderRadius: 14,
    paddingVertical: 14, alignItems: 'center',
  },
  searchBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  chipTextActive: { color: colors.primary },
  resultsHead: { fontSize: 14, fontWeight: '700', color: colors.muted, letterSpacing: 0.3 },
  provCard: { gap: 12 },
  provAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  provAvatarText: { color: '#fff', fontWeight: '800', fontSize: 20 },
  provName: { fontSize: 16, fontWeight: '800', color: colors.ink },
  provDesc: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  catTag: { backgroundColor: colors.primaryLight, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  catTagText: { fontSize: 12, color: colors.primary, fontWeight: '700' },
  provMeta: { fontSize: 13, color: colors.muted, fontWeight: '600', flex: 1 },
  provPrice: { fontSize: 13, color: colors.primary, fontWeight: '800' },
});
