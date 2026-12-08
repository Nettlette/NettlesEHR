import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth, useCan } from '@/auth/auth-context';
import { HeaderButton } from '@/components/header-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PatientContext } from '@/components/patient-context';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fullName, type Patient } from '@/lib/patients';

// Opens on Overview when /patient/:id is visited.
export const unstable_settings = { anchor: 'index' };

type IconProps = { color: string; size: number };

// Subtabs, left to right. `name` is the file in this folder.
const SUBTABS: { name: string; path: string; title: string; icon: (p: IconProps) => ReactNode }[] = [
  { name: 'index', path: '', title: 'Overview', icon: (p) => <Ionicons name="person-outline" {...p} /> },
  { name: 'vitals', path: '/vitals', title: 'Vitals', icon: (p) => <MaterialCommunityIcons name="heart-pulse" {...p} /> },
  { name: 'height-weight', path: '/height-weight', title: 'H/W', icon: (p) => <MaterialCommunityIcons name="ruler" {...p} /> },
  // No outline pill exists in the bundled icon sets; this is the solid one.
  { name: 'rx', path: '/rx', title: 'Rx', icon: (p) => <MaterialCommunityIcons name="pill" {...p} /> },
  { name: 'incidents', path: '/incidents', title: 'Incidents', icon: (p) => <Ionicons name="warning-outline" {...p} /> },
  { name: 'records', path: '/records', title: 'Records', icon: (p) => <Ionicons name="document-text-outline" {...p} /> },
];

/** Patient page: header with Home and Edit, subtabs across the top. */
export default function PatientLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { request } = useAuth();
  const canEdit = useCan('patients.edit');
  const theme = useTheme();
  const [patient, setPatient] = useState<Patient | null>(null);

  // For the header title on every subtab; Overview shows load errors.
  useEffect(() => {
    let cancelled = false;
    request<{ patient: Patient }>(`/api/patients/${encodeURIComponent(id)}`)
      .then((r) => !cancelled && setPatient(r.patient))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, request]);

  const current = patient?.id === id ? patient : null;

  return (
    <PatientContext.Provider value={{ patient: current, setPatient }}>
      <Stack.Screen
        options={{
          title: current ? fullName(current) : 'Patient',
          // Replaces the default back arrow; always returns to Home, even when opened from a link.
          headerBackVisible: false,
          headerLeft: () => <HeaderButton title="‹ Home" label="Back to Home" variant="back" onPress={() => router.dismissTo('/')} />,
          headerRight:
            canEdit && current
              ? () => (
                  <HeaderButton
                    icon="pencil-outline"
                    label={`Edit ${fullName(current)}`}
                    onPress={() => router.push({ pathname: '/patient/[id]/edit', params: { id: current.id } })}
                  />
                )
              : undefined,
        }}
      />
      <Tabs>
        {/* Name and MRN above the subtabs, so they show on every subtab. */}
        {current && (
          <ThemedView style={styles.heading}>
            <View style={styles.headingInner}>
              <ThemedText type="subtitle">{fullName(current)}</ThemedText>
              <ThemedText type="code">MRN {current.mrn}</ThemedText>
            </View>
          </ThemedView>
        )}
        <TabList style={[styles.tabList, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
          {SUBTABS.map((t) => (
            <TabTrigger key={t.name} name={t.name} href={`/patient/${id}${t.path}` as Href} asChild>
              <SubTabButton icon={t.icon}>{t.title}</SubTabButton>
            </TabTrigger>
          ))}
        </TabList>
        <TabSlot />
      </Tabs>
    </PatientContext.Provider>
  );
}

// `ref` is dropped: its type from TabTriggerSlotProps doesn't match Pressable's, and it isn't needed.
function SubTabButton({
  children,
  isFocused,
  icon,
  ref: _ref,
  ...props
}: TabTriggerSlotProps & { icon: (p: IconProps) => ReactNode }) {
  const theme = useTheme();
  const color = isFocused ? theme.accentText : theme.textSecondary;
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [styles.subTab, pressed && styles.pressed]}>
      <View style={[styles.subTabInner, { borderBottomColor: isFocused ? theme.accentText : 'transparent' }]}>
        {icon({ color, size: 22 })}
        <ThemedText type="small" numberOfLines={1} style={[styles.label, { color }]}>
          {children}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.two },
  headingInner: { gap: Spacing.one, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  tabList: { flexDirection: 'row', justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  subTab: { flex: 1, maxWidth: 120 },
  subTabInner: { alignItems: 'center', gap: 2, paddingVertical: Spacing.two, borderBottomWidth: 2 },
  label: { fontSize: 11, fontWeight: 600 },
  pressed: { opacity: 0.6 },
});
