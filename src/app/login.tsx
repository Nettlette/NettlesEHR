import { useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import { Button, ErrorMessage, FormScreen, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';

export default function LoginScreen() {
  const { signIn, verifyTwoFactor } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState('');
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

  const submitPassword = () =>
    run(async () => {
      const result = await signIn(username.trim(), password);
      if (result.mfaRequired) {
        setMfaToken(result.mfaToken);
        setPassword('');
      }
    });

  const submitCode = () =>
    run(async () => {
      try {
        await verifyTwoFactor(mfaToken!, code);
      } catch (e) {
        setCode('');
        // The 2FA step timed out or ran out of attempts: go back to the password step.
        if (e instanceof Error && e.message.includes('start again')) setMfaToken(null);
        throw e;
      }
    });

  if (mfaToken) {
    return (
      <FormScreen>
        <ThemedText type="subtitle">Two-factor check</ThemedText>
        <ThemedText themeColor="textSecondary">
          Enter the 6-digit code from your authenticator app, or one of your recovery codes.
        </ThemedText>
        <TextField
          label="Code"
          value={code}
          onChangeText={setCode}
          autoFocus
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={11}
          onSubmitEditing={submitCode}
        />
        <ErrorMessage message={error} />
        <Button title="Verify" onPress={submitCode} loading={loading} />
        <Button
          title="Back"
          variant="secondary"
          onPress={() => {
            setMfaToken(null);
            setCode('');
            setError(null);
          }}
        />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <ThemedText type="subtitle">Sign in</ThemedText>
      <TextField
        label="Username"
        value={username}
        onChangeText={setUsername}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submitPassword}
      />
      <ErrorMessage message={error} />
      <Button title="Sign in" onPress={submitPassword} loading={loading} />
      <ThemedText type="small" themeColor="textSecondary">
        Accounts are by invitation only. Contact your administrator for access or a password reset.
      </ThemedText>
    </FormScreen>
  );
}
