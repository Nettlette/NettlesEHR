import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AllergyList } from '@/components/allergy-list';
import { ErrorMessage } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Palette, Spacing } from '@/constants/theme';
import { ageLabel, fullName, sexLabel, type Patient } from '@/lib/patients';

/** All patients (staff only), sorted by last then first name. Tap a row to open the patient. */
export function PatientList({ header }: { header?: ReactElement }) {
  const { request } = useAuth();
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await request<{ patients: Patient[] }>('/api/patients');
      setPatients(res.patients);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load patients.');
    }
  }, [request]);

  // Reload whenever Home comes back into view.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <FlatList
      data={patients ?? []}
      keyExtractor={(p) => p.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListHeaderComponent={
        <View style={styles.header}>
          {header}
          <ThemedText type="smallBold">
            Patients{patients ? ` (${patients.length})` : ''}
          </ThemedText>
          <ErrorMessage message={error} />
        </View>
      }
      ListEmptyComponent={
        patients === null && !error ? (
          <ActivityIndicator />
        ) : patients?.length === 0 ? (
          <ThemedText themeColor="textSecondary">No patients yet.</ThemedText>
        ) : undefined
      }
      renderItem={({ item }) => <PatientRow patient={item} />}
    />
  );
}

function PatientRow({ patient }: { patient: Patient }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${fullName(patient)}, MRN ${patient.mrn}`}
      onPress={() => router.push({ pathname: '/patient/[id]', params: { id: patient.id } })}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView type="backgroundMuted" style={styles.row}>
        <View style={styles.topLine}>
          <ThemedText type="smallBold" style={styles.name}>
            {fullName(patient)}
          </ThemedText>
          <ThemedText type="code">MRN {patient.mrn}</ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {ageLabel(patient.age)} · {sexLabel(patient.sex)} · Blood type {patient.bloodType ?? 'unknown'}
        </ThemedText>
        <AllergyList allergies={patient.allergies} />
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    gap: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: { gap: Spacing.three, marginBottom: Spacing.one },
  row: { borderRadius: 10, padding: Spacing.three, gap: Spacing.one, borderWidth: 1, borderColor: Palette.grey },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  name: { flexShrink: 1, fontSize: 16 },
  pressed: { opacity: 0.7 },
});
