import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';

import { useCan } from '@/auth/auth-context';
import { NewPatientButton } from '@/components/new-patient-button';
import { SectionIcons, type Section } from '@/components/section-icons';
import { useTheme } from '@/hooks/use-theme';

// Tab order, left to right: Home, the sections below in this order, Account.
// Users and Equipment live under Management as subtabs.
const SECTIONS: { name: Section; title: string }[] = [
  { name: 'reports', title: 'Reports' },
  { name: 'billing', title: 'Billing' },
  { name: 'management', title: 'Management' },
  { name: 'certifications', title: 'Certifications' },
  { name: 'protocols', title: 'Protocols' },
];

export default function TabLayout() {
  const theme = useTheme();
  const canViewUsers = useCan('users.view');
  const canCreatePatients = useCan('patients.create');

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.accentText,
        // Always stack the label under the icon (wide screens default to side-by-side).
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontSize: 10, textAlign: 'center' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerRight: canCreatePatients ? () => <NewPatientButton /> : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color as string} size={size} />,
        }}
      />

      {SECTIONS.map(({ name, title }) => {
        const Icon = SectionIcons[name];
        return (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              // Management opens on Users for admins, otherwise on Settings.
              href:
                name === 'management'
                  ? canViewUsers
                    ? '/management/users'
                    : '/management/settings'
                  : undefined,
              tabBarIcon: ({ color, size }) => <Icon color={color as string} size={size} />,
            }}
          />
        );
      })}

      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" color={color as string} size={size} />,
        }}
      />

      {/* Starter-template screens, kept as files but not shown in the tab bar. */}
      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="search" options={{ href: null }} />
    </Tabs>
  );
}
