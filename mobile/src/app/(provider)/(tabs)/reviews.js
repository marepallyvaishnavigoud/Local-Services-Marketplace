import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text } from 'react-native';
import { providerApi, reviewApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Card, Empty, Notice, Page, Stars, Title, uiStyles } from '../../../components/ui';
export default function ProviderReviews() {
 const [reviews,setReviews]=useState([]);const [summary,setSummary]=useState(null);const [error,setError]=useState('');
 const load=useCallback(async()=>{try{const p=await providerApi.profile();const [r,s]=await Promise.all([reviewApi.list(p.profile.provider_id,{limit:50}),reviewApi.summary(p.profile.provider_id)]);setReviews(r.reviews||[]);setSummary(s.summary);}catch(e){setError(errorMessage(e));}},[]);useFocusEffect(useCallback(() => { load(); }, [load]));
 return <Page><Title eyebrow="Customer feedback">Reviews</Title><Card><Stars value={summary?.average_rating||0}/><Text style={uiStyles.body}>{summary?.total_reviews||0} total reviews · breakdown from completed services</Text>{[5,4,3,2,1].map(n=><Text key={n} style={uiStyles.body}>{n}★  {summary?.rating_distribution?.[n]||0}</Text>)}</Card><Notice>{error}</Notice>{reviews.length===0?<Empty title="No reviews yet" body="Reviews will be listed here when customers rate completed service requests."/>:reviews.map(r=><Card key={r.id}><Stars value={r.rating}/><Text style={uiStyles.cardTitle}>{r.customer.display_name}</Text>{r.comment?<Text style={uiStyles.body}>{r.comment}</Text>:null}<Text style={uiStyles.body}>{r.category?.name} · {new Date(r.created_at).toLocaleDateString()}</Text></Card>)}</Page>;
}
