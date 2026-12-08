import { Stack } from 'expo-router';

import { useCan } from '@/auth/auth-context';
import { NewPatientButton } from '@/components/new-patient-button';

// Home tab: its own page stack, so patient pages open inside the tab and keep the tab bar.
export const unstable_settings = { anchor: 'index' };

export default function HomeLayout() {
  const canCreatePatients = useCan('patients.create');
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: 'Home', headerRight: canCreatePatients ? () => <NewPatientButton /> : undefined }}
      />
      <Stack.Screen name="patient/[id]" options={{ title: 'Patient' }} />
    </Stack>
  );
}
