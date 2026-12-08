import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { useAuth, useCan } from '@/auth/auth-context';
import { ContactForm } from '@/components/contact-form';
import { ErrorMessage, FormScreen } from '@/components/form';
import type { EmergencyContact } from '@/lib/contacts';

export default function NewContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { request } = useAuth();
  const canEdit = useCan('patients.edit');
  const url = `/api/patients/${encodeURIComponent(id)}/contacts`;
  // Needed to know whether this will be the first (and so primary) contact.
  const [hasContacts, setHasContacts] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canEdit) return;
    request<{ contacts: EmergencyContact[] }>(url)
      .then((res) => setHasContacts(res.contacts.length > 0))
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load contacts.'));
  }, [url, canEdit, request]);

  if (!canEdit || hasContacts === null) {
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
    <ContactForm
      primaryLocked={!hasContacts}
      primaryNote={
        hasContacts
          ? 'Turning this on replaces the current primary contact.'
          : "The patient's first contact is always primary."
      }
      submitLabel="Add contact"
      onSubmit={async (body) => {
        await request(url, body);
        router.back(); // the patient page reloads when it comes back into view
      }}
    />
  );
}
