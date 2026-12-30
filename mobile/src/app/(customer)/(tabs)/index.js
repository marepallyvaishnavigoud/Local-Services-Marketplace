import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ImageBackground, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { customerApi, requestApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { useSession } from '../../../auth/session';
import { Avatar, Badge, Card, colors, Empty, Notice, Page, Row, Section, ServiceImage, Stars } from '../../../components/ui';
import { getServiceVisual, homeServicesHero } from '../../../components/serviceImages';

export default function CustomerHome() {
  const { user } = useSession();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([customerApi.categories(), customerApi.providers({ availability: 'available' }), requestApi.list({ limit: 3 })])
      .then(([c, p, r]) => { setCategories(c.categories || []); setProviders(p.providers || []); setRequests(r.requests || []); })
      .catch(e => setError(errorMessage(e)));
  }, []);

  const find = () => router.push({ pathname: '/(customer)/(tabs)/explore', params: search.trim() ? { search: search.trim() } : {} });
  return <Page>
    <Notice>{error}</Notice>
    <ImageBackground source={{ uri: homeServicesHero.uri }} imageStyle={s.heroImage} style={s.hero} accessibilityLabel={homeServicesHero.alt}>
      <View style={s.heroShade} />
      <View style={s.heroContent}>
        <Text style={s.heroEyebrow}>LOCAL HELP, WELL FOUND</Text>
        <Text style={s.heroTitle}>A better home starts with the right people.</Text>
        <Text style={s.heroSubtitle}>Book trusted professionals around your neighborhood.</Text>
        <View style={s.searchBar}>
          <Text style={s.searchIcon}>⌕</Text>
          <TextInput value={search} onChangeText={setSearch} placeholder="What can we help with?" placeholderTextColor="#74847D" style={s.searchInput} returnKeyType="search" onSubmitEditing={find} />
          <Pressable onPress={find} style={s.searchButton}><Text style={s.searchButtonText}>Search</Text></Pressable>
        </View>
      </View>
    </ImageBackground>

    <Section title="Explore services" action="Browse all" onAction={find} />
    <View style={s.categories}>
      {categories.slice(0, 8).map(c => <Pressable key={c.id} onPress={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { category_id: c.id } })} style={({ pressed }) => [s.category, pressed && { opacity: 0.9 }]}>
        <ServiceImage uri={getServiceVisual(c.name).uri} alt={getServiceVisual(c.name).alt} style={s.categoryImage} />
        <View style={s.categoryCopy}><View style={s.categoryMark}><Text style={s.categoryMarkText}>{String(c.name || 'S').slice(0, 1).toUpperCase()}</Text></View><Text style={s.categoryName} numberOfLines={1}>{c.name}</Text><Text style={s.categoryHint}>Find local pros</Text></View>
      </Pressable>)}
    </View>

    <View style={s.sectionBlock}><Section title="Recommended professionals" action="See all" onAction={find} />
      {providers.length ? <View style={s.providerGrid}>{providers.slice(0, 4).map(p => <Card key={p.provider_id} onPress={() => router.push(`/(customer)/provider/${p.provider_id}`)} elevated style={s.providerCard}>
        <Row><Avatar name={p.business_name || 'P'} size={46} /><Badge tone="good" size="sm">Available</Badge></Row>
        <Text style={s.providerName} numberOfLines={1}>{p.business_name}</Text><Stars value={p.average_rating || 0} size="sm" />
        <Text style={s.providerDesc} numberOfLines={2}>{p.description || (p.categories || []).map(c => c.name).join(' · ') || 'Local home service professional'}</Text>
        <Text style={s.providerArea} numberOfLines={1}>⌖  {(p.service_areas || []).slice(0, 2).join(', ') || 'Serving nearby areas'}</Text>
      </Card>)}</View> : <Empty title="New professionals are joining" body="Browse services to find available providers in your area." />}
    </View>

    <View style={s.sectionBlock}><Section title="Recent bookings" action="My requests" onAction={() => router.push('/(customer)/(tabs)/requests')} />
      {requests.length ? requests.map(r => <Pressable key={r.id} onPress={() => router.push(`/(customer)/request/${r.id}`)}><Card style={s.booking}><View style={s.bookingIcon}><Text style={s.categoryMarkText}>⌂</Text></View><View style={{ flex: 1, gap: 4 }}><Text style={s.providerName}>{r.category?.name || 'Service request'}</Text><Text style={s.providerArea}>{r.provider?.business_name || 'Provider'} · {r.requested_date}</Text></View><Badge tone={r.status === 'completed' ? 'good' : r.status === 'pending' ? 'warn' : r.status === 'rejected' || r.status === 'cancelled' ? 'bad' : 'info'} size="sm">{r.status.replace('_', ' ')}</Badge></Card></Pressable>) : <Text style={s.emptyText}>Your upcoming bookings will be easy to track here.</Text>}
    </View>
    <View style={s.footerHello}><Text style={s.footerTitle}>Welcome, {user?.name?.split(' ')[0] || 'neighbor'}</Text><Text style={s.providerArea}>Your home service hub is ready when you are.</Text></View>
  </Page>;
}

const s = StyleSheet.create({
  hero: { minHeight: 310, overflow: 'hidden', borderRadius: 22, justifyContent: 'flex-end', backgroundColor: '#345D4B' }, heroImage: { borderRadius: 22 }, heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(12,31,24,0.56)' }, heroContent: { padding: 24, gap: 10, maxWidth: 700 }, heroEyebrow: { color: '#BCE9D5', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }, heroTitle: { color: '#fff', fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8 }, heroSubtitle: { color: 'rgba(255,255,255,0.83)', fontSize: 15 },
  searchBar: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#fff', borderRadius: 14, padding: 6, paddingLeft: 13, maxWidth: 560 }, searchIcon: { color: colors.primary, fontSize: 25 }, searchInput: { flex: 1, minWidth: 80, color: colors.ink, fontSize: 14, paddingVertical: 10 }, searchButton: { backgroundColor: colors.primary, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 10 }, searchButtonText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, category: { flexGrow: 1, flexBasis: 230, minWidth: 145, overflow: 'hidden', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 17 }, categoryImage: { height: 130, width: '100%', borderRadius: 0 }, categoryCopy: { padding: 13, gap: 4 }, categoryMark: { position: 'absolute', right: 12, top: -18, width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primary, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }, categoryMarkText: { color: '#fff', fontWeight: '800', fontSize: 14 }, categoryName: { color: colors.ink, fontSize: 15, fontWeight: '800' }, categoryHint: { color: colors.muted, fontSize: 12 }, sectionBlock: { gap: 12 }, providerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, providerCard: { flexGrow: 1, flexBasis: 245, gap: 9 }, providerName: { color: colors.ink, fontSize: 15, fontWeight: '800' }, providerDesc: { color: colors.muted, fontSize: 13, lineHeight: 18 }, providerArea: { color: colors.muted, fontSize: 12, fontWeight: '600' }, booking: { flexDirection: 'row', alignItems: 'center', gap: 12 }, bookingIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, emptyText: { color: colors.muted, fontSize: 14, padding: 10 }, footerHello: { backgroundColor: colors.primaryLight, padding: 18, borderRadius: 16, gap: 4 }, footerTitle: { color: colors.primary, fontSize: 17, fontWeight: '800' },
});
