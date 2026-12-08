export type EmergencyContact = {
  id: string;
  patientId: string;
  fullName: string;
  phone: string;
  relationship: string | null;
  isPrimary: boolean;
};

/** Fields sent when creating or updating a contact. */
export type ContactInput = Pick<EmergencyContact, 'fullName' | 'phone' | 'isPrimary'> & { relationship: string };
