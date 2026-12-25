import { Text } from 'react-native';
import { useSession } from '../../../auth/session';
import { Button, Card, Page, Title, uiStyles } from '../../../components/ui';
export default function CustomerAccount() { const {user,signOut}=useSession();return <Page><Title eyebrow="Account">Your profile</Title><Card><Text style={uiStyles.cardTitle}>{user?.name}</Text><Text style={uiStyles.body}>{user?.email}</Text><Text style={uiStyles.body}>Customer account</Text></Card><Button title="Sign out" variant="outline" onPress={signOut}/></Page>; }
