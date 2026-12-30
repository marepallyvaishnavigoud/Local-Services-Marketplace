import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { providerApi, reviewApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import {
  Avatar, Card, colors, Empty, Loading,
  Notice, Page, Row, Stars, Title, uiStyles,
} from '../../../components/ui';

function ReviewCard({ r }) {
  return (
    <Card style={rv.card}>
      <Row style={{ alignItems: 'flex-start' }}>
        <Avatar name={r.customer?.display_name || 'C'} size={40} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={rv.reviewerName}>{r.customer?.display_name || 'Customer'}</Text>
          <Stars value={r.rating} size="sm" />
        </View>
        <Text style={rv.date}>{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
      </Row>
      {r.comment ? <Text style={rv.comment}>{r.comment}</Text> : null}
      {r.category?.name ? (
        <View style={rv.categoryTag}>
          <Text style={rv.categoryTagText}>{r.category.name}</Text>
        </View>
      ) : null}
    </Card>
  );
}

export default function ProviderReviews() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = await providerApi.profile();
      const [r, s] = await Promise.all([
        reviewApi.list(p.profile.provider_id, { limit: 50 }),
        reviewApi.summary(p.profile.provider_id),
      ]);
      setReviews(r.reviews || []);
      setSummary(s.summary);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading && !reviews.length) return <Loading fullscreen />;

  const avg = Number(summary?.average_rating || 0);
  const total = summary?.total_reviews || 0;

  return (
    <Page>
      <Title eyebrow="Customer feedback">Reviews & Ratings</Title>
      <Notice>{error}</Notice>

      {/* Summary card */}
      <Card elevated style={rv.summaryCard}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ gap: 6 }}>
            <Text style={rv.avgBig}>{avg.toFixed(1)}</Text>
            <Stars value={avg} size="lg" />
            <Text style={uiStyles.subtitle}>{total} {total === 1 ? 'review' : 'reviews'}</Text>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            {[5, 4, 3, 2, 1].map(n => {
              const count = summary?.rating_distribution?.[n] || 0;
              const pct = total ? (count / total) * 100 : 0;
              return (
                <Row key={n} style={{ gap: 8 }}>
                  <Text style={rv.barLabel}>{n}★</Text>
                  <View style={rv.barBg}>
                    <View style={[rv.barFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={rv.barCount}>{count}</Text>
                </Row>
              );
            })}
          </View>
        </Row>
      </Card>

      {reviews.length === 0 ? (
        <Empty icon="★" title="No reviews yet" body="Reviews will appear here after customers rate completed services." />
      ) : (
        <View style={{ gap: 10 }}>
          <Text style={rv.listHead}>{total} Review{total !== 1 ? 's' : ''}</Text>
          {reviews.map(r => <ReviewCard key={r.id} r={r} />)}
        </View>
      )}
    </Page>
  );
}

const rv = StyleSheet.create({
  summaryCard: { gap: 12 },
  avgBig: { fontSize: 52, fontWeight: '800', color: colors.ink, letterSpacing: -2, lineHeight: 56 },
  barLabel: { width: 24, fontSize: 12, color: colors.muted, fontWeight: '700', textAlign: 'right' },
  barBg: { flex: 1, height: 7, backgroundColor: colors.borderLight, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.star, borderRadius: 4 },
  barCount: { width: 22, fontSize: 12, color: colors.muted, fontWeight: '600' },
  listHead: { fontSize: 16, fontWeight: '800', color: colors.ink },
  card: { gap: 10 },
  reviewerName: { fontSize: 15, fontWeight: '700', color: colors.ink },
  date: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  comment: { fontSize: 14, color: colors.inkMid, lineHeight: 21 },
  categoryTag: { backgroundColor: colors.primaryLight, alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  categoryTagText: { fontSize: 12, color: colors.primary, fontWeight: '700' },
});
