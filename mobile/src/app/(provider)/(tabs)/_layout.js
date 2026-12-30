import { Tabs } from 'expo-router';
import { Platform, Text, useWindowDimensions } from 'react-native';
import { colors } from '../../../components/ui';

function Icon({ symbol, focused }) {
  const icons = { Overview: '⊞', Requests: '📋', Reviews: '★', Profile: '⚙' };
  return (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{icons[symbol]}</Text>
  );
}

const tabBar = {
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.mutedLight,
  tabBarStyle: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    height: 64,
    paddingBottom: 8,
    paddingTop: 6,
  },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.primary,
  headerTitleStyle: { fontWeight: '800', color: colors.ink },
  headerShadowVisible: false,
};

export default function ProviderTabs() {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 960;
  const options = {
    ...tabBar,
    tabBarPosition: desktop ? 'left' : 'bottom',
    tabBarVariant: desktop ? 'material' : 'uikit',
    tabBarLabelPosition: desktop ? 'beside-icon' : 'below-icon',
    tabBarItemStyle: desktop ? { minHeight: 48, marginVertical: 4, borderRadius: 12, paddingHorizontal: 12 } : undefined,
    tabBarStyle: desktop
      ? { backgroundColor: colors.surface, borderRightColor: colors.border, borderRightWidth: 1, width: 232, paddingHorizontal: 14, paddingTop: 20 }
      : tabBar.tabBarStyle,
  };
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Overview', tabBarLabel: 'Overview',
          tabBarIcon: ({ focused }) => <Icon symbol="Overview" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: 'Requests', tabBarLabel: 'Requests',
          tabBarIcon: ({ focused }) => <Icon symbol="Requests" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="reviews"
        options={{
          title: 'Reviews', tabBarLabel: 'Reviews',
          tabBarIcon: ({ focused }) => <Icon symbol="Reviews" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile', tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <Icon symbol="Profile" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
