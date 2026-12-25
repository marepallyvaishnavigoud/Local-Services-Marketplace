import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { reviewApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Card, Empty, Notice, Page, Stars, Title, uiStyles } from '../../../components/ui';
export default function ReviewsScreen() {
 const {providerId}=useLocalSearchParams(); const [reviews,setReviews]=useState([]); const [summary,setSummary]=useState(null); const [error,setError]=useState('');
 const load=useCallback(async()=>{try{const [r,s]=await Promise.all([reviewApi.list(providerId,{limit:50}),reviewApi.summary(providerId)]);setReviews(r.reviews||[]);setSummary(s.summary);}catch(e){setError(errorMessage(e));}},[providerId]); useFocusEffect(useCallback(() => { load(); }, [load]));
 return <Page><Title eyebrow="Customer feedback" subtitle={`${summary?.total_reviews||0} ratings from completed jobs.`}>Provider reviews</Title><Card><Stars value={summary?.average_rating||0}/><Card style={{padding:12}}><Text style={uiStyles.cardTitle}>Rating distribution</Text>{[5,4,3,2,1].map(n=><Text key={n} style={uiStyles.body}>{n} stars  ·  {summary?.rating_distribution?.[n]||0}</Text>)}</Card></Card><Notice>{error}</Notice>{reviews.length===0?<Empty title="No reviews yet" body="Customer feedback will appear here after completed services."/>:reviews.map(r=><Card key={r.id}><Stars value={r.rating}/><Text style={uiStyles.cardTitle}>{r.customer.display_name}</Text>{r.comment?<Text style={uiStyles.body}>{r.comment}</Text>:null}<Text style={uiStyles.body}>{r.category?.name} · {new Date(r.created_at).toLocaleDateString()}</Text></Card>)}</Page>;
}
