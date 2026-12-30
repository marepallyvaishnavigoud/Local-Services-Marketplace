import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { providerApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import {
  Avatar, Badge, Button, Card, colors, Divider,
  Loading, Notice, Page, Row, Title, uiStyles,
} from '../../../components/ui';

function statusTone(s) {
  if (s === 'pending') return 'warn';
  if (s === 'completed') return 'good';
  if (s === 'rejected' || s === 'cancelled') return 'bad';
  if (s === 'accepted' || s === 'in_progress') return 'info';
  return 'neutral';
}

function InfoRow({ icon, label, value }) {
  if (!value) return null;
  return (
    <Row style={{ alignItems: 'flex-start', gap: 10 }}>
      <Text style={rd.infoIcon}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={rd.infoLabel}>{label}</Text>
        <Text style={rd.infoValue}>{value}</Text>
      </View>
    </Row>
  );
}

export default function ProviderRequestDetail() {
  const { requestId } = useLocalSearchParams();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    providerApi.request(requestId)
      .then(r => setRequest(r.request))
      .catch(e => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [requestId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function act(fn) {
    setBusy(true); setError('');
    try { await fn(); await load(); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  if (loading && !request) return <Loading fullscreen />;
  if (!request) return <Page><Notice>{error || 'Request not found.'}</Notice></Page>;

  return (
    <Page>
      <Row>
        <Title eyebrow="Service request">{request.category?.name}</Title>
        <Badge tone={statusTone(request.status)}>
          {request.status.replace('_', ' ')}
        </Badge>
      </Row>

      {/* Customer info */}
      <Card elevated>
        <Text style={rd.sectionHead}>Customer</Text>
        <Row style={{ gap: 12 }}>
          <Avatar name={request.customer?.name || 'C'} size={48} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={rd.customerName}>{request.customer?.name}</Text>
            {request.customer?.email ? <Text style={uiStyles.subtitle}>{request.customer.email}</Text> : null}
          </View>
        </Row>
      </Card>

      {/* Request details */}
      <Card>
        <Text style={rd.sectionHead}>Request Details</Text>
        <Divider />
        <InfoRow icon="📝" label="Description" value={request.description} />
        <InfoRow icon="📍" label="Service Address" value={request.service_address} />
        <InfoRow icon="📅" label="Requested Date" value={request.requested_date} />
        <InfoRow icon="🕐" label="Preferred Time" value={request.preferred_time || 'Flexible'} />
        {request.additional_notes ? <InfoRow icon="💬" label="Notes" value={request.additional_notes} /> : null}
      </Card>

      {/* Status history */}
      <Card>
        <Text style={rd.sectionHead}>Status Timeline</Text>
        <Divider />
        <View style={{ gap: 12 }}>
          {(request.status_history || []).map((s, i) => (
            <Row key={i} style={{ alignItems: 'flex-start', gap: 12 }}>
              <View style={rd.timelineDot} />
              <View style={{ flex: 1 }}>
                <Text style={rd.timelineStatus}>{s.new_status.replace('_', ' ')}</Text>
                <Text style={rd.timelineDate}>{new Date(s.changed_at).toLocaleString('en-IN')}</Text>
                {s.reason ? <Text style={uiStyles.subtitle}>Reason: {s.reason}</Text> : null}
              </View>
            </Row>
          ))}
        </View>
      </Card>

      <Notice>{error}</Notice>

      {/* Actions */}
      {request.status === 'pending' && (
        <View style={{ gap: 10 }}>
          <Button
            title={busy ? 'Updating…' : '✓ Accept Request'}
            onPress={() => act(() => providerApi.accept(requestId))}
            disabled={busy}
          />
          <Button
            title="✗ Decline Request"
            variant="outline"
            onPress={() => act(() => providerApi.reject(requestId))}
            disabled={busy}
          />
        </View>
      )}
      {request.status === 'accepted' && (
        <Button
          title={busy ? 'Updating…' : '⚡ Mark In Progress'}
          onPress={() => act(() => providerApi.updateStatus(requestId, 'in_progress'))}
          disabled={busy}
        />
      )}
      {request.status === 'in_progress' && (
        <Button
          title={busy ? 'Updating…' : '✅ Mark Completed'}
          onPress={() => act(() => providerApi.updateStatus(requestId, 'completed'))}
          disabled={busy}
        />
      )}
    </Page>
  );
}

const rd = StyleSheet.create({
  sectionHead: { fontSize: 14, fontWeight: '800', color: colors.muted, letterSpacing: 0.5, textTransform: 'uppercase' },
  customerName: { fontSize: 17, fontWeight: '800', color: colors.ink },
  infoIcon: { fontSize: 18, width: 28, textAlign: 'center' },
  infoLabel: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  infoValue: { fontSize: 15, color: colors.ink, fontWeight: '500', marginTop: 2, lineHeight: 21 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary, marginTop: 5 },
  timelineStatus: { fontSize: 14, fontWeight: '700', color: colors.ink, textTransform: 'capitalize' },
  timelineDate: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
