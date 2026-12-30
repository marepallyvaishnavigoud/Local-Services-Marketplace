import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { providerApi, reviewApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { useSession } from '../../../auth/session';
import { Avatar, Badge, Button, Card, colors, Divider, Loading, Notice, Page, Row, Stars, uiStyles } from '../../../components/ui';

const statusTone = (status) => status === 'pending' ? 'warn' : status === 'completed' ? 'good' : status === 'rejected' || status === 'cancelled' ? 'bad' : status === 'accepted' || status === 'in_progress' ? 'info' : 'neutral';

export default function ProviderDashboard() {
  const { user } = useSession();
  const [data, setData] = useState(null);
  const [rating, setRating] = useState(null);
  const [recent, setRecent] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const d = await providerApi.dashboard();
      setData(d);
      const [summary, requestResult, reviewResult] = await Promise.all([
        reviewApi.summary(d.profile.provider_id),
        providerApi.requests({ limit: 4 }),
        reviewApi.list(d.profile.provider_id, { limit: 3 }),
      ]);
      setRating(summary.summary);
      setRecent(requestResult.requests || []);
      setReviews(reviewResult.reviews || []);
    } catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (loading && !data) return <Loading fullscreen />;

  const stats = data ? [
    { label: 'Incoming requests', value: data.total_incoming_requests, icon: '↘', tone: colors.primaryLight },
    { label: 'Pending', value: data.pending_requests, icon: '◷', tone: '#FFF5E5' },
    { label: 'Active', value: (data.accepted_requests || 0) + (data.in_progress_requests || 0), icon: '↗', tone: '#EDF4FF' },
    { label: 'Completed', value: data.completed_requests, icon: '✓', tone: '#EAF7F0' },
  ] : [];
  const profile = data?.profile;

  return <Page>
    <Notice>{error}</Notice>
    <View style={s.welcome}>
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={s.eyebrow}>PROVIDER WORKSPACE</Text>
        <Text style={s.title}>Good to see you, {user?.name?.split(' ')[0] || 'there'}</Text>
        <Text style={uiStyles.subtitle}>Here’s what’s happening with your business today.</Text>
      </View>
      <Avatar name={profile?.business_name || user?.name || 'P'} size={56} />
    </View>

    <Card elevated style={[s.availability, profile?.is_available && s.available]}>
      <Row>
        <View style={s.statusDot} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.cardHeading}>Your availability</Text>
          <Text style={s.meta}>{profile?.is_available ? 'Customers can find and request your services.' : 'You are hidden from customer search results.'}</Text>
        </View>
        <Badge tone={profile?.is_available ? 'good' : 'neutral'}>{profile?.is_available ? 'Available' : 'Paused'}</Badge>
      </Row>
      <Button title="Manage profile" variant="ghost" compact onPress={() => router.push('/(provider)/(tabs)/profile')} />
    </Card>

    <View style={s.section}>
      <Row><Text style={s.sectionTitle}>Request overview</Text><Text style={s.meta}>Live totals</Text></Row>
      <View style={s.stats}>
        {stats.map(item => <Card key={item.label} elevated style={s.stat}>
          <View style={[s.statIcon, { backgroundColor: item.tone }]}><Text style={s.statGlyph}>{item.icon}</Text></View>
          <Text style={s.statValue}>{item.value ?? 0}</Text><Text style={s.statLabel}>{item.label}</Text>
        </Card>)}
      </View>
    </View>

    <View style={s.columns}>
      <Card elevated style={s.panel}>
        <Row><Text style={s.sectionTitle}>Recent requests</Text><Text onPress={() => router.push('/(provider)/(tabs)/requests')} style={s.action}>View all →</Text></Row>
        {recent.length ? recent.map(r => <Pressable key={r.id} onPress={() => router.push(`/(provider)/requests/${r.id}`)} style={s.activity}>
          <View style={s.activityIcon}><Text style={s.statGlyph}>⌂</Text></View>
          <View style={{ flex: 1, gap: 4 }}><Text style={s.activityTitle}>{r.category?.name || 'Service request'} · {r.customer?.name || 'Customer'}</Text><Text style={s.meta} numberOfLines={1}>{r.requested_date} · {r.service_address || 'Address not provided'}</Text></View>
          <Badge tone={statusTone(r.status)} size="sm">{r.status.replace('_', ' ')}</Badge>
        </Pressable>) : <Text style={s.meta}>New customer requests will appear here.</Text>}
      </Card>

      <Card elevated style={s.panel}>
        <Row><Text style={s.sectionTitle}>Customer rating</Text><Text onPress={() => router.push('/(provider)/(tabs)/reviews')} style={s.action}>Reviews →</Text></Row>
        <Row style={s.ratingRow}><Text style={s.rating}>{Number(rating?.average_rating || 0).toFixed(1)}</Text><View style={{ flex: 1, gap: 6 }}><Stars value={rating?.average_rating || 0} size="sm"/><Text style={s.meta}>{rating?.total_reviews || 0} customer reviews</Text></View></Row>
        {[5, 4, 3, 2, 1].map(n => { const count = rating?.rating_distribution?.[n] || 0; const pct = rating?.total_reviews ? count / rating.total_reviews * 100 : 0; return <Row key={n} style={s.barRow}><Text style={s.barLabel}>{n}</Text><View style={s.barBg}><View style={[s.barFill, { width: `${pct}%` }]} /></View><Text style={s.meta}>{count}</Text></Row>; })}
        <Divider />
        <Text style={s.cardHeading}>Recent feedback</Text>
        {reviews.length ? reviews.slice(0, 2).map(r => <View key={r.id} style={s.review}><Row><Text style={s.activityTitle}>{r.customer?.display_name || 'Customer'}</Text><Stars value={r.rating} size="sm"/></Row><Text style={s.meta} numberOfLines={2}>{r.comment || 'Rated your service.'}</Text></View>) : <Text style={s.meta}>Your reviews will show here after completed services.</Text>}
      </Card>
    </View>

    <View style={s.section}><Text style={s.sectionTitle}>Quick actions</Text><View style={s.actions}>
      <Button title="View requests" onPress={() => router.push('/(provider)/(tabs)/requests')} style={s.quickButton}/>
      <Button title="Edit profile" variant="outline" onPress={() => router.push('/(provider)/(tabs)/profile')} style={s.quickButton}/>
      <Button title="Read reviews" variant="outline" onPress={() => router.push('/(provider)/(tabs)/reviews')} style={s.quickButton}/>
    </View></View>
  </Page>;
}

const s = StyleSheet.create({
  welcome: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 6 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }, title: { color: colors.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },
  availability: { borderColor: colors.border, gap: 14 }, available: { borderColor: '#B5E5D1' }, statusDot: { width: 10, height: 10, borderRadius: 6, backgroundColor: colors.primary },
  cardHeading: { color: colors.ink, fontSize: 15, fontWeight: '750' }, meta: { color: colors.muted, fontSize: 13, lineHeight: 19 }, section: { gap: 12 }, sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, stat: { flexGrow: 1, flexBasis: 210, gap: 5, padding: 17 }, statIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, statGlyph: { color: colors.primary, fontSize: 18, fontWeight: '800' }, statValue: { color: colors.ink, fontSize: 28, fontWeight: '800', marginTop: 5 }, statLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start' }, panel: { flexGrow: 1, flexBasis: 360, gap: 14 }, action: { color: colors.primary, fontSize: 13, fontWeight: '700' }, activity: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.borderLight }, activityIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' }, activityTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' }, ratingRow: { justifyContent: 'flex-start', gap: 15, paddingVertical: 4 }, rating: { color: colors.primary, fontSize: 38, fontWeight: '800', letterSpacing: -1.2 }, barRow: { gap: 9 }, barLabel: { width: 12, color: colors.muted, fontSize: 12, fontWeight: '700' }, barBg: { flex: 1, height: 7, overflow: 'hidden', borderRadius: 4, backgroundColor: colors.borderLight }, barFill: { height: '100%', backgroundColor: colors.star, borderRadius: 4 }, review: { gap: 5 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, quickButton: { flexGrow: 1, flexBasis: 180 },
});
