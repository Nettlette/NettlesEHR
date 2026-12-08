import { createContext, useContext } from 'react';

import type { Patient } from '@/lib/patients';

/**
 * The patient shown by the patient page's subtabs. The subtab layout loads it for the
 * header; Overview reloads it on focus (e.g. after Edit) and passes it back with setPatient.
 */
export const PatientContext = createContext<{ patient: Patient | null; setPatient: (patient: Patient) => void }>({
  patient: null,
  setPatient: () => {},
});

export const usePatientContext = () => useContext(PatientContext);
