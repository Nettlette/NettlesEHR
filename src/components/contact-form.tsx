import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { Button, ErrorMessage, FormScreen, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ContactInput, EmergencyContact } from '@/lib/contacts';

/**
 * Emergency contact form, used for adding and editing.
 * primaryLocked: the switch is forced on (first contact, or already the primary).
 */
export function ContactForm({
  initial,
  primaryLocked,
  primaryNote,
  submitLabel,
  onSubmit,
}: {
  initial?: EmergencyContact;
  primaryLocked: boolean;
  primaryNote?: string;
  submitLabel: string;
  onSubmit: (contact: ContactInput) => Promise<void>;
}) {
  const theme = useTheme();
  const [fullName, setFullName] = useState(initial?.fullName ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [relationship, setRelationship] = useState(initial?.relationship ?? '');
  const [isPrimary, setIsPrimary] = useState(primaryLocked || (initial?.isPrimary ?? false));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setError(null);
    if (!fullName.trim()) return setError('Name is required.');
    if (!phone.trim()) return setError('Phone number is required.');
    setSaving(true);
    try {
      await onSubmit({ fullName, phone, relationship, isPrimary: primaryLocked || isPrimary });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the contact.');
      setSaving(false);
    }
  }

  return (
    <FormScreen>
      <TextField label="Full name *" value={fullName} onChangeText={setFullName} autoCapitalize="words" autoComplete="off" />
      <TextField label="Phone *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="off" />
      <TextField
        label="Relationship"
        value={relationship}
        onChangeText={setRelationship}
        autoCapitalize="words"
        placeholder="e.g. Spouse, Parent, Friend"
      />
      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <ThemedText type="smallBold">Primary contact</ThemedText>
          {primaryNote && (
            <ThemedText type="small" themeColor="textSecondary">
              {primaryNote}
            </ThemedText>
          )}
        </View>
        <Switch
          accessibilityLabel="Primary contact"
          value={primaryLocked || isPrimary}
          onValueChange={setIsPrimary}
          disabled={primaryLocked}
          trackColor={{ true: Accent.background, false: theme.border }}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        * Required
      </ThemedText>
      <ErrorMessage message={error} />
      <Button title={submitLabel} onPress={save} loading={saving} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  switchText: { flex: 1, gap: Spacing.half },
});
