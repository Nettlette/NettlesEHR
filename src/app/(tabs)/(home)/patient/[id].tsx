import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAuth, useCan } from '@/auth/auth-context';
import { AllergyList } from '@/components/allergy-list';
import { Button, ErrorMessage } from '@/components/form';
import { HeaderButton } from '@/components/header-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Danger, MaxContentWidth, Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { EmergencyContact } from '@/lib/contacts';
import { ageLabel, formatDate, fullName, sexLabel, type Patient } from '@/lib/patients';

export default function PatientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { request } = useAuth();
  const canEdit = useCan('patients.edit');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [error, setError] = useState<string | null>(null);

  const deleteContact = useCallback(
    async (contact: EmergencyContact) => {
      const base = `/api/patients/${encodeURIComponent(id)}/contacts`;
      try {
        await request(`${base}/${encodeURIComponent(contact.id)}`, undefined, 'DELETE');
        // Reload: deleting the primary moves "primary" to another contact.
        setContacts((await request<{ contacts: EmergencyContact[] }>(base)).contacts);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not delete contact.');
      }
    },
    [id, request]
  );

  // Load (and reload after returning from Edit) whenever this page comes into view.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const base = `/api/patients/${encodeURIComponent(id)}`;
      Promise.all([
        request<{ patient: Patient }>(base),
        request<{ contacts: EmergencyContact[] }>(`${base}/contacts`),
      ])
        .then(([p, c]) => {
          if (!cancelled) {
            setPatient(p.patient);
            setContacts(c.contacts);
            setError(null);
          }
        })
        .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Could not load patient.'));
      return () => {
        cancelled = true;
      };
    }, [id, request])
  );

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen
        options={{
          title: patient ? fullName(patient) : 'Patient',
          // Replaces the default back arrow; always returns to Home, even when opened from a link.
          headerBackVisible: false,
          headerLeft: () => <HeaderButton title="‹ Home" label="Back to Home" variant="back" onPress={() => router.dismissTo('/')} />,
          headerRight:
            canEdit && patient
              ? () => (
                  <HeaderButton
                    icon="pencil-outline"
                    label={`Edit ${fullName(patient)}`}
                    onPress={() => router.push({ pathname: '/patient/[id]/edit', params: { id: patient.id } })}
                  />
                )
              : undefined,
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <ErrorMessage message={error} />
        {!patient && !error && <ActivityIndicator />}
        {patient && (
          <>
            <View style={styles.heading}>
              <ThemedText type="subtitle">{fullName(patient)}</ThemedText>
              <ThemedText type="code">MRN {patient.mrn}</ThemedText>
            </View>

            <Section title="Details">
              <Field label="Date of birth" value={`${formatDate(patient.birthdate)} (${ageLabel(patient.age)})`} />
              <Field label="Sex" value={sexLabel(patient.sex)} />
              <Field label="Blood type" value={patient.bloodType} />
            </Section>

            <Section title="Allergies">
              <AllergyList allergies={patient.allergies} />
            </Section>

            <Section title="Contact">
              <Field label="Phone" value={patient.phone} />
              <Field label="Email" value={patient.email} />
              <Field label="Address" value={patient.address} />
            </Section>

            <Section title="Emergency Contacts">
              {contacts.length === 0 && (
                <ThemedText type="small" themeColor="textSecondary">
                  No emergency contacts yet.
                </ThemedText>
              )}
              {contacts.map((c) => (
                <ContactRow
                  key={c.id}
                  contact={c}
                  onEdit={
                    canEdit
                      ? () =>
                          router.push({
                            pathname: '/patient/[id]/contacts/[contactId]',
                            params: { id: patient.id, contactId: c.id },
                          })
                      : undefined
                  }
                  onDelete={canEdit ? () => confirmDelete(c, () => deleteContact(c)) : undefined}
                />
              ))}
              {canEdit && (
                <Button
                  title="+ Add contact"
                  variant="blue"
                  onPress={() => router.push({ pathname: '/patient/[id]/contacts/new', params: { id: patient.id } })}
                />
              )}
            </Section>
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <ThemedView type="backgroundMuted" style={styles.section}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {children}
    </ThemedView>
  );
}

/** Asks before deleting; Alert.alert has no buttons on web, so use confirm() there. */
function confirmDelete(contact: EmergencyContact, onConfirm: () => void) {
  const message = `Delete ${contact.fullName} from emergency contacts?`;
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert('Delete contact', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}

function ContactRow({
  contact,
  onEdit,
  onDelete,
}: {
  contact: EmergencyContact;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.contact, { borderBottomColor: theme.border }]}>
      <View style={styles.contactText}>
        <View style={styles.contactName}>
          <ThemedText type="smallBold">{contact.fullName}</ThemedText>
          {contact.isPrimary && (
            <View style={styles.primaryBadge}>
              <ThemedText type="small" style={styles.primaryText}>
                Primary
              </ThemedText>
            </View>
          )}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {[contact.relationship, contact.phone].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
      {onEdit && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${contact.fullName}`} hitSlop={8} onPress={onEdit}>
          <MaterialCommunityIcons name="pencil-outline" size={22} color={theme.link} />
        </Pressable>
      )}
      {onDelete && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete ${contact.fullName}`}
          hitSlop={8}
          onPress={onDelete}
          style={({ pressed }) => [styles.deleteButton, { opacity: pressed ? 0.7 : 1 }]}>
          <ThemedText type="smallBold" style={styles.deleteText}>
            ✕
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <View style={styles.field}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText type="small" selectable style={styles.value}>
        {value || '—'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  heading: { gap: Spacing.one },
  section: { borderRadius: 10, padding: Spacing.three, gap: Spacing.two, borderWidth: 1, borderColor: Palette.grey },
  field: { flexDirection: 'row', gap: Spacing.three },
  label: { width: 110 },
  value: { flex: 1 },
  contact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contactText: { flex: 1, gap: Spacing.half },
  contactName: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  primaryBadge: { backgroundColor: Accent.background, borderRadius: 999, paddingHorizontal: Spacing.two },
  primaryText: { color: Accent.text, fontSize: 12 },
  deleteButton: {
    backgroundColor: Danger.background,
    borderRadius: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: { color: Danger.text, lineHeight: 18 },
});
