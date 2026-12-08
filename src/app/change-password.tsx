import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { useAuth, useUser, type User } from '@/auth/auth-context';
import { Button, ErrorMessage, FormScreen, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';

const MIN_LENGTH = 12;

export default function ChangePasswordScreen() {
  const { request, setUser, signOut, showNotice } = useAuth();
  const user = useUser();
  // Invited users (or after an admin reset) land here with a temporary password.
  const forced = user.mustChangePassword;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    if (newPassword.length < MIN_LENGTH) return setError(`New password must be at least ${MIN_LENGTH} characters.`);
    if (newPassword !== confirm) return setError('New passwords do not match.');
    setLoading(true);
    try {
      const res = await request<{ user: User }>('/api/auth/change-password', { currentPassword, newPassword });
      if (forced) {
        // Clearing mustChangePassword unlocks the tabs; the guard then lands on Home.
        showNotice('Password changed successfully.');
      } else {
        router.back();
      }
      setUser(res.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <FormScreen>
      <Stack.Screen
        options={{ title: forced ? 'Choose a password' : 'Change password', headerBackVisible: !forced }}
      />
      {forced && (
        <ThemedText themeColor="textSecondary">
          Welcome, {user.username}. Replace your temporary password with one of your own to continue.
        </ThemedText>
      )}
      <TextField
        label={forced ? 'Temporary password' : 'Current password'}
        value={currentPassword}
        onChangeText={setCurrentPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />
      <TextField
        label="New password"
        value={newPassword}
        onChangeText={setNewPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        placeholder={`At least ${MIN_LENGTH} characters`}
      />
      <TextField
        label="Confirm new password"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
      />
      <ErrorMessage message={error} />
      <Button title={forced ? 'Set password' : 'Change password'} onPress={submit} loading={loading} />
      {forced && <Button title="Sign out" variant="secondary" onPress={signOut} />}
      {!forced && (
        <ThemedText type="small" themeColor="textSecondary">
          Your other devices will be signed out.
        </ThemedText>
      )}
    </FormScreen>
  );
}
