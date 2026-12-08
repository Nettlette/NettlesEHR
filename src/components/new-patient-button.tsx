import { router } from 'expo-router';

import { HeaderButton } from '@/components/header-button';

/** Header button that opens the new-patient form. Styling lives in header-button.tsx. */
export function NewPatientButton() {
  return <HeaderButton title="+ New Patient" label="New patient" onPress={() => router.push('/patient/new')} />;
}
