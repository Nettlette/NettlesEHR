import { router } from 'expo-router';

import { useAuth, useCan } from '@/auth/auth-context';
import { ErrorMessage, FormScreen } from '@/components/form';
import { PatientForm } from '@/components/patient-form';
import type { Patient } from '@/lib/patients';

export default function NewPatientScreen() {
  const { request } = useAuth();
  const canCreate = useCan('patients.create');

  if (!canCreate) {
    return (
      <FormScreen>
        <ErrorMessage message="You don't have permission to add patients." />
      </FormScreen>
    );
  }

  return (
    <PatientForm
      submitLabel="Save patient"
      onSubmit={async (body) => {
        const { patient } = await request<{ patient: Patient }>('/api/patients', body);
        // Replace the form with the new patient's page, so Back returns to the list.
        // Close this form and open the new patient's page in the tabs underneath.
        router.dismissTo({ pathname: '/patient/[id]', params: { id: patient.id } });
      }}
    />
  );
}
