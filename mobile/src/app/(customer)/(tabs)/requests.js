import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { requestApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Badge, Card, Empty, Notice, Page, Row, Title, uiStyles } from '../../../components/ui';
export default function CustomerRequests() {
 const [requests,setRequests]=useState([]);const [error,setError]=useState('');
 const load=useCallback(()=>{requestApi.list({limit:50}).then(r=>setRequests(r.requests||[])).catch(e=>setError(errorMessage(e)));},[]);useFocusEffect(useCallback(() => { load(); }, [load]));
 return <Page><Title eyebrow="Bookings" subtitle="Track each request from booking through completion.">My requests</Title><Notice>{error}</Notice>{requests.length===0&&!error?<Empty title="No requests yet" body="When you book a local provider, your requests will show up here."/>:requests.map(r=><Pressable key={r.id} onPress={()=>router.push(`/(customer)/request/${r.id}`)}><Card><Row><Text style={uiStyles.cardTitle}>{r.category?.name||'Service request'}</Text><Badge tone={r.status==='completed'?'good':r.status==='rejected'||r.status==='cancelled'?'bad':r.status==='pending'?'warn':'neutral'}>{r.status.replace('_',' ')}</Badge></Row><Text style={uiStyles.body}>{r.provider?.business_name}</Text><Text style={uiStyles.body}>{r.requested_date} · {r.service_address}</Text></Card></Pressable>)}</Page>;
}
