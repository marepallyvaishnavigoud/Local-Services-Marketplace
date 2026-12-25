import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { customerApi } from '../../../api/services';
import { errorMessage } from '../../../api/client';
import { Button, Card, Notice, Page, Section, Title, uiStyles, colors } from '../../../components/ui';
export default function CustomerHome() {
 const [categories,setCategories]=useState([]); const [error,setError]=useState('');
 useEffect(()=>{customerApi.categories().then(r=>setCategories(r.categories||[])).catch(e=>setError(errorMessage(e)));},[]);
 return <Page><Title eyebrow="Your neighborhood, made easier" subtitle="Book reliable local professionals for the jobs that matter.">How can we help?</Title><Card style={{backgroundColor:colors.mint,borderColor:colors.mint}}><Text style={{fontSize:34}}>⌂</Text><Text style={uiStyles.cardTitle}>Find the right local pro</Text><Text style={uiStyles.body}>Browse skilled providers, compare ratings, and request a time that works for you.</Text><Button title="Explore services" onPress={()=>router.push('/(customer)/(tabs)/explore')} /></Card><Notice>{error}</Notice><Section title="Popular categories" action="See all" onAction={()=>router.push('/(customer)/(tabs)/explore')} />{categories.slice(0,6).map(c=><Card key={c.id} style={{paddingVertical:13}}><Text onPress={()=>router.push({pathname:'/(customer)/(tabs)/explore',params:{category_id:c.id}})} style={{fontWeight:'700',color:colors.ink}}>{c.name}  ›</Text>{c.description?<Text style={uiStyles.body}>{c.description}</Text>:null}</Card>)}</Page>;
}
