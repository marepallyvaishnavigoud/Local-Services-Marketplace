import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { customerApi, reviewApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Button, Card, Notice, Page, Row, Stars, Title, uiStyles, Badge } from '../../../components/ui';
export default function ProviderDetail() {
 const {providerId}=useLocalSearchParams(); const [provider,setProvider]=useState(null); const [summary,setSummary]=useState(null); const [error,setError]=useState('');
 useEffect(()=>{Promise.all([customerApi.provider(providerId),reviewApi.summary(providerId)]).then(([p,r])=>{setProvider(p.provider);setSummary(r.summary);}).catch(e=>setError(errorMessage(e)));},[providerId]);
 if(!provider) return <Page><Notice>{error}</Notice></Page>;
 return <Page><Title eyebrow="Local provider">{provider.business_name}</Title><Card><Text style={uiStyles.body}>{provider.description}</Text><Row><Stars value={summary?.average_rating||0}/><Text style={uiStyles.body}>{summary?.total_reviews||0} reviews</Text></Row><Text style={uiStyles.body}>Areas: {(provider.service_areas||[]).join(', ')}</Text><Text style={uiStyles.body}>Indicative price: {provider.indicative_price==null?'Contact for pricing':`₹${provider.indicative_price}`}</Text><Row style={{justifyContent:'flex-start',flexWrap:'wrap'}}>{(provider.categories||[]).map(c=><Badge key={c.id}>{c.name}</Badge>)}</Row></Card><Button title="Request this service" onPress={()=>router.push({pathname:'/(customer)/request/new',params:{provider_id:provider.provider_id}})}/><Button title="Read customer reviews" variant="outline" onPress={()=>router.push(`/(customer)/reviews/${provider.provider_id}`)}/></Page>;
}
