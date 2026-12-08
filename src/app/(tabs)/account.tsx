import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { useAuth, useUser } from '@/auth/auth-context';
import { ROLE_LABELS } from '@/auth/permissions';
import { Button, FormScreen } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Palette, Spacing } from '@/constants/theme';

export default function AccountScreen() {
  const { signOut } = useAuth();
  const user = useUser();

  return (
    <FormScreen>
      <ThemedView type="backgroundMuted" style={styles.card}>
        <ThemedText type="smallBold">{user.username}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {user.email}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Role: {ROLE_LABELS[user.role]}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Two-factor authentication: {user.twoFactorEnabled ? 'on' : 'off'}
        </ThemedText>
      </ThemedView>
      <Button title="Change password" variant="blue" onPress={() => router.push('/change-password')} />
      <Button
        title={user.twoFactorEnabled ? 'Manage two-factor' : 'Turn on two-factor'}
        variant="blue"
        onPress={() => router.push('/two-factor')}
      />
      <Button title="Sign out" variant="danger" onPress={signOut} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 10, padding: Spacing.three, gap: Spacing.one, borderWidth: 1, borderColor: Palette.grey },
});
