import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet } from 'react-native';

import { useCan } from '@/auth/auth-context';
import { ACCENT } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Opened when /management is visited without a subtab. Settings is visible to everyone;
// the Management tab button itself opens Users for admins (see (tabs)/_layout.tsx).
export const unstable_settings = { anchor: 'settings' };

/** Management section with subtabs across the top. */
export default function ManagementLayout() {
  const canViewUsers = useCan('users.view');
  const theme = useTheme();

  return (
    <Tabs>
      <TabList style={[styles.tabList, { backgroundColor: theme.background, borderBottomColor: theme.backgroundSelected }]}>
        {/* Admins only; not rendering the trigger removes the subtab entirely. */}
        {canViewUsers && (
          <TabTrigger name="users" href="/management/users" asChild>
            <SubTabButton>Users</SubTabButton>
          </TabTrigger>
        )}
        <TabTrigger name="settings" href="/management/settings" asChild>
          <SubTabButton>Settings</SubTabButton>
        </TabTrigger>
        <TabTrigger name="vehicles" href="/management/vehicles" asChild>
          <SubTabButton>Vehicles</SubTabButton>
        </TabTrigger>
        <TabTrigger name="equipment" href="/management/equipment" asChild>
          <SubTabButton>Equipment</SubTabButton>
        </TabTrigger>
      </TabList>
      <TabSlot />
    </Tabs>
  );
}

// `ref` is dropped: its type from TabTriggerSlotProps doesn't match Pressable's, and it isn't needed.
function SubTabButton({ children, isFocused, ref: _ref, ...props }: TabTriggerSlotProps) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [styles.subTab, pressed && styles.pressed]}>
      <ThemedView
        style={[styles.subTabInner, { borderBottomColor: isFocused ? ACCENT : 'transparent', backgroundColor: 'transparent' }]}>
        <ThemedText type="smallBold" style={{ color: isFocused ? ACCENT : theme.textSecondary }}>
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabList: {
    flexDirection: 'row',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  subTab: { flex: 1, maxWidth: 160 },
  subTabInner: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderBottomWidth: 2,
  },
  pressed: { opacity: 0.6 },
});
