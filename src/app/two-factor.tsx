import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { useAuth, useUser, type User } from '@/auth/auth-context';
import { Button, ErrorMessage, FormScreen, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type Setup = { secret: string; otpauthUri: string };

export default function TwoFactorScreen() {
  const { request, setUser } = useAuth();
  const user = useUser();

  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState<Setup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(action: () => Promise<void>) {
    setError(null);
    setLoading(true);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  // 3. Shown once, right after enabling.
  if (recoveryCodes) {
    return (
      <FormScreen>
        <ThemedText type="subtitle">Save your recovery codes</ThemedText>
        <ThemedText themeColor="textSecondary">
          Each code works once, if you lose access to your authenticator app. Store them somewhere safe. They
          won&apos;t be shown again.
        </ThemedText>
        <ThemedView type="backgroundElement" style={styles.codes}>
          {recoveryCodes.map((c) => (
            <ThemedText key={c} type="code" selectable>
              {c}
            </ThemedText>
          ))}
        </ThemedView>
        <Button title="Copy codes" variant="secondary" onPress={() => Clipboard.setStringAsync(recoveryCodes.join('\n'))} />
        <Button title="I've saved them" onPress={() => router.back()} />
      </FormScreen>
    );
  }

  // Turning 2FA off.
  if (user.twoFactorEnabled) {
    return (
      <FormScreen>
        <ThemedText type="subtitle">Two-factor is on</ThemedText>
        <ThemedText themeColor="textSecondary">
          To turn it off, confirm your password and a current code (or a recovery code).
        </ThemedText>
        <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
        <TextField label="Code" value={code} onChangeText={setCode} autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={11} />
        <ErrorMessage message={error} />
        <Button
          title="Turn off two-factor"
          variant="danger"
          loading={loading}
          onPress={() =>
            run(async () => {
              const res = await request<{ user: User }>('/api/auth/2fa/disable', { password, code });
              setUser(res.user);
              router.back();
            })
          }
        />
      </FormScreen>
    );
  }

  // 2. Add the key to an authenticator app and confirm a code.
  if (setup) {
    const grouped = setup.secret.match(/.{1,4}/g)?.join(' ');
    return (
      <FormScreen>
        <ThemedText type="subtitle">Add to your authenticator</ThemedText>
        <ThemedText themeColor="textSecondary">
          In an authenticator app (such as Google Authenticator, Microsoft Authenticator or 1Password), add an
          account and enter this setup key:
        </ThemedText>
        <ThemedView type="backgroundElement" style={styles.codes}>
          <ThemedText type="code" selectable>
            {grouped}
          </ThemedText>
        </ThemedView>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button title="Copy key" variant="secondary" onPress={() => Clipboard.setStringAsync(setup.secret)} />
          </View>
          {Platform.OS !== 'web' && (
            <View style={styles.flex}>
              <Button
                title="Open app"
                variant="secondary"
                onPress={() => Linking.openURL(setup.otpauthUri).catch(() => setError('No authenticator app found.'))}
              />
            </View>
          )}
        </View>
        <TextField
          label="6-digit code from the app"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={6}
        />
        <ErrorMessage message={error} />
        <Button
          title="Turn on two-factor"
          loading={loading}
          onPress={() =>
            run(async () => {
              const res = await request<{ user: User; recoveryCodes: string[] }>('/api/auth/2fa/enable', { code });
              setRecoveryCodes(res.recoveryCodes);
              setUser(res.user);
            })
          }
        />
      </FormScreen>
    );
  }

  // 1. Confirm the password to start.
  return (
    <FormScreen>
      <ThemedText type="subtitle">Turn on two-factor</ThemedText>
      <ThemedText themeColor="textSecondary">
        After your password, you&apos;ll also enter a code from an authenticator app when you sign in.
      </ThemedText>
      <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
      <ErrorMessage message={error} />
      <Button
        title="Continue"
        loading={loading}
        onPress={() =>
          run(async () => {
            setSetup(await request<Setup>('/api/auth/2fa/setup', { password }));
            setPassword('');
          })
        }
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  codes: { borderRadius: 10, padding: Spacing.three, gap: Spacing.one, alignItems: 'center' },
  row: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
});
