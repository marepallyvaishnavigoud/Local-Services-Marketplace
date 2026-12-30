import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { providerApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Avatar, Badge, Button, Card, colors, Empty, Loading, Notice, Page, Row, Title } from '../../../components/ui';

const statusTone = (status) => status === 'pending' ? 'warn' : status === 'completed' ? 'good' : status === 'rejected' || status === 'cancelled' ? 'bad' : status === 'accepted' || status === 'in_progress' ? 'info' : 'neutral';
const filters = ['All', 'Pending', 'Accepted', 'In progress', 'Completed', 'Rejected'];
const matchesFilter = (status, filter) => filter === 'All' || status === filter.toLowerCase().replace(' ', '_');

export default function ProviderRequests() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const load = useCallback(() => {
    setLoading(true); setError('');
    providerApi.requests({ limit: 50 }).then(r => setRequests(r.requests || [])).catch(e => setError(errorMessage(e))).finally(() => setLoading(false));
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function update(r, next) {
    setBusyId(r.id); setError('');
    try {
      if (next === 'accepted') await providerApi.accept(r.id);
      else if (next === 'rejected') await providerApi.reject(r.id);
      else await providerApi.updateStatus(r.id, next);
      load();
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusyId(''); }
  }
  const visible = requests.filter(r => matchesFilter(r.status, filter));
  if (loading && !requests.length) return <Loading fullscreen />;
  return <Page>
    <Title eyebrow="Manage your work" subtitle="Review incoming jobs and keep every customer updated.">Service requests</Title>
    <Notice>{error}</Notice>
    <View style={s.filters}>{filters.map(f => <Pressable key={f} onPress={() => setFilter(f)} style={[s.filter, filter === f && s.filterActive]}><Text style={[s.filterText, filter === f && s.filterTextActive]}>{f}</Text></Pressable>)}</View>
    <Text style={s.count}>{visible.length} {visible.length === 1 ? 'request' : 'requests'}</Text>
    {visible.length ? visible.map(r => <Card key={r.id} elevated style={s.card}>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 5 }}><Text style={s.service}>{r.category?.name || 'Service request'}</Text><Text style={s.description} numberOfLines={2}>{r.description}</Text></View>
        <Badge tone={statusTone(r.status)}>{r.status.replace('_', ' ')}</Badge>
      </Row>
      <View style={s.customer}><Avatar name={r.customer?.name || 'Customer'} size={38}/><View style={{ flex: 1, gap: 2 }}><Text style={s.name}>{r.customer?.name || 'Customer'}</Text><Text style={s.meta}>{r.customer?.email || 'Customer request'}</Text></View></View>
      <View style={s.details}><Text style={s.meta}>⌖  {r.service_address || 'Location not provided'}</Text><Text style={s.meta}>◷  {r.requested_date}{r.preferred_time ? ` · ${r.preferred_time}` : ''}</Text></View>
      <Pressable onPress={() => router.push(`/(provider)/requests/${r.id}`)}><Text style={s.viewDetails}>Open request details →</Text></Pressable>
      {r.status === 'pending' ? <View style={s.actions}><Button title={busyId === r.id ? 'Updating…' : 'Accept request'} compact onPress={() => update(r, 'accepted')} disabled={!!busyId} style={s.flexButton}/><Button title="Decline" compact variant="outline" onPress={() => update(r, 'rejected')} disabled={!!busyId} style={s.flexButton}/></View> : null}
      {r.status === 'accepted' ? <Button title={busyId === r.id ? 'Updating…' : 'Mark in progress'} compact onPress={() => update(r, 'in_progress')} disabled={!!busyId}/> : null}
      {r.status === 'in_progress' ? <Button title={busyId === r.id ? 'Updating…' : 'Mark completed'} compact onPress={() => update(r, 'completed')} disabled={!!busyId}/> : null}
    </Card>) : <Empty icon="⌂" title={filter === 'All' ? 'No requests yet' : `No ${filter.toLowerCase()} requests`} body="Requests from customers will appear here when they book your services." />}
  </Page>;
}

const s = StyleSheet.create({ filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, filter: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }, filterActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary }, filterText: { color: colors.muted, fontSize: 12, fontWeight: '700' }, filterTextActive: { color: colors.primary }, count: { color: colors.muted, fontSize: 13, fontWeight: '600' }, card: { gap: 12 }, service: { color: colors.ink, fontSize: 16, fontWeight: '800' }, description: { color: colors.muted, fontSize: 13, lineHeight: 19 }, customer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.borderLight }, name: { color: colors.ink, fontSize: 14, fontWeight: '700' }, meta: { color: colors.muted, fontSize: 12, lineHeight: 18 }, details: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, viewDetails: { color: colors.primary, fontSize: 13, fontWeight: '700' }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, flexButton: { flexGrow: 1, flexBasis: 140 } });
