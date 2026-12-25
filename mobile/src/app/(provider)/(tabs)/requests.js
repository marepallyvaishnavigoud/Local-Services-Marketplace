import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { providerApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Badge, Card, Empty, Notice, Page, Row, Title, uiStyles } from '../../../components/ui';
export default function ProviderRequests() {
 const [requests,setRequests]=useState([]);const [error,setError]=useState('');const load=useCallback(()=>{providerApi.requests({limit:50}).then(r=>setRequests(r.requests||[])).catch(e=>setError(errorMessage(e)));},[]);useFocusEffect(useCallback(() => { load(); }, [load]));
 return <Page><Title eyebrow="Incoming work" subtitle="Respond to requests and keep customers updated.">Service requests</Title><Notice>{error}</Notice>{requests.length===0?<Empty title="No incoming requests" body="New customer bookings will appear here."/>:requests.map(r=><Pressable key={r.id} onPress={()=>router.push(`/(provider)/requests/${r.id}`)}><Card><Row><Text style={uiStyles.cardTitle}>{r.category?.name}</Text><Badge tone={r.status==='pending'?'warn':r.status==='completed'?'good':'neutral'}>{r.status.replace('_',' ')}</Badge></Row><Text style={uiStyles.body}>{r.customer?.name} · {r.requested_date}</Text><Text style={uiStyles.body}>{r.description}</Text></Card></Pressable>)}</Page>;
}
