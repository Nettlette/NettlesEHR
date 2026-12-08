import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { useAuth, useCan } from '@/auth/auth-context';
import { ErrorMessage, FormScreen } from '@/components/form';
import { PatientForm } from '@/components/patient-form';
import type { Patient } from '@/lib/patients';

export default function EditPatientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { request } = useAuth();
  const canEdit = useCan('patients.edit');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [error, setError] = useState<string | null>(null);
  const url = `/api/patients/${encodeURIComponent(id)}`;

  useEffect(() => {
    if (!canEdit) return;
    let cancelled = false;
    request<{ patient: Patient }>(url)
      .then((res) => !cancelled && setPatient(res.patient))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Could not load patient.'));
    return () => {
      cancelled = true;
    };
  }, [url, canEdit, request]);

  if (!canEdit || !patient) {
    return (
      <FormScreen>
        {!canEdit ? (
          <ErrorMessage message="You don't have permission to edit patients." />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : (
          <ActivityIndicator />
        )}
      </FormScreen>
    );
  }

  return (
    <PatientForm
      initial={patient}
      submitLabel="Save changes"
      onSubmit={async (body) => {
        await request(url, body, 'PUT');
        router.back(); // the patient page reloads when it comes back into view
      }}
    />
  );
}
