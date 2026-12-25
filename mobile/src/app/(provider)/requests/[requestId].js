import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { providerApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Badge, Button, Card, Notice, Page, Row, Title, uiStyles } from '../../../components/ui';
export default function ProviderRequestDetail() {
 const {requestId}=useLocalSearchParams();const [request,setRequest]=useState(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 const load=useCallback(()=>providerApi.request(requestId).then(r=>setRequest(r.request)).catch(e=>setError(errorMessage(e))),[requestId]);useFocusEffect(useCallback(() => { load(); }, [load]));
 async function act(fn){setBusy(true);setError('');try{await fn();await load();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
 if(!request)return <Page><Notice>{error}</Notice></Page>;
 return <Page><Title eyebrow="Incoming request">{request.category?.name}</Title><Card><Row><Text style={uiStyles.cardTitle}>{request.customer?.name}</Text><Badge>{request.status.replace('_',' ')}</Badge></Row><Text style={uiStyles.body}>{request.description}</Text><Text style={uiStyles.body}>{request.service_address}</Text><Text style={uiStyles.body}>{request.requested_date} · {request.preferred_time||'Time flexible'}</Text>{request.additional_notes?<Text style={uiStyles.body}>Notes: {request.additional_notes}</Text>:null}</Card><Card><Text style={uiStyles.cardTitle}>Status history</Text>{(request.status_history||[]).map((s,i)=><Text key={i} style={uiStyles.body}>{s.new_status.replace('_',' ')} · {new Date(s.changed_at).toLocaleString()}</Text>)}</Card>{request.status==='pending'?<><Button title={busy?'Updating…':'Accept request'} onPress={()=>act(()=>providerApi.accept(requestId))} disabled={busy}/><Button title="Decline request" variant="outline" onPress={()=>act(()=>providerApi.reject(requestId))} disabled={busy}/></>:null}{request.status==='accepted'?<Button title="Mark work in progress" onPress={()=>act(()=>providerApi.updateStatus(requestId,'in_progress'))} disabled={busy}/>:null}{request.status==='in_progress'?<Button title="Mark service completed" onPress={()=>act(()=>providerApi.updateStatus(requestId,'completed'))} disabled={busy}/>:null}<Notice>{error}</Notice></Page>;
}
