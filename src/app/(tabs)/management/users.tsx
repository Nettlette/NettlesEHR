import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { useAuth, useCan, useUser } from '@/auth/auth-context';
import { ROLE_LABELS, ROLES, type Role } from '@/auth/permissions';
import { ACCENT, ErrorMessage } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AdminUser = {
  id: string;
  username: string;
  email: string;
  role: Role;
  twoFactorEnabled: boolean;
  mustChangePassword: boolean;
  disabled: boolean;
};

export default function UsersScreen() {
  const { request } = useAuth();
  const me = useUser();
  const canManage = useCan('users.manage');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await request<{ users: AdminUser[] }>('/api/admin/users');
      setUsers(res.users);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load users.');
    } finally {
      setRefreshing(false);
    }
  }, [request]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function changeRole(user: AdminUser, role: Role) {
    if (role === user.role) return;
    setSavingId(user.id);
    setError(null);
    try {
      await request('/api/admin/users/role', { userId: user.id, role });
      setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, role } : u)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change role.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <ThemedView style={styles.flex}>
      <FlatList
        data={users}
        keyExtractor={(u) => u.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        ListHeaderComponent={<ErrorMessage message={error} />}
        renderItem={({ item }) => {
          const isMe = item.id === me.id;
          return (
            <ThemedView type="backgroundMuted" style={styles.card}>
              <ThemedText type="smallBold">
                {item.username}
                {isMe ? ' (you)' : ''}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {item.email}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[
                  item.twoFactorEnabled ? '2FA on' : '2FA off',
                  item.mustChangePassword && 'invite pending',
                  item.disabled && 'disabled',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
              <View style={styles.roles}>
                {ROLES.map((role) => (
                  <RoleChip
                    key={role}
                    label={ROLE_LABELS[role]}
                    selected={item.role === role}
                    // Admins can't change their own role, so there's always an admin left.
                    disabled={!canManage || isMe || savingId === item.id}
                    onPress={() => changeRole(item, role)}
                  />
                ))}
              </View>
            </ThemedView>
          );
        }}
      />
    </ThemedView>
  );
}

function RoleChip({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? ACCENT : theme.background, opacity: disabled && !selected ? 0.5 : 1 },
      ]}>
      <ThemedText type="small" style={{ color: selected ? Accent.text : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: 600, alignSelf: 'center' },
  card: { borderRadius: 10, padding: Spacing.three, gap: Spacing.one, borderWidth: 1, borderColor: Palette.grey },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
  chip: { borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
});
