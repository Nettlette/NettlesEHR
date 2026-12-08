import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { useAuth, useCan } from '@/auth/auth-context';
import { AllergyList } from '@/components/allergy-list';
import { ErrorMessage } from '@/components/form';
import { HeaderButton } from '@/components/header-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Palette, Spacing } from '@/constants/theme';
import { ageLabel, formatDate, fullName, sexLabel, type Patient } from '@/lib/patients';

export default function PatientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { request } = useAuth();
  const canEdit = useCan('patients.edit');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load (and reload after returning from Edit) whenever this page comes into view.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      request<{ patient: Patient }>(`/api/patients/${encodeURIComponent(id)}`)
        .then((res) => {
          if (!cancelled) {
            setPatient(res.patient);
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
                    title="Edit"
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
});
