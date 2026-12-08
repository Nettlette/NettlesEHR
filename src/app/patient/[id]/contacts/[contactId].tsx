import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { useAuth, useCan } from '@/auth/auth-context';
import { ContactForm } from '@/components/contact-form';
import { ErrorMessage, FormScreen } from '@/components/form';
import type { EmergencyContact } from '@/lib/contacts';

export default function EditContactScreen() {
  const { id, contactId } = useLocalSearchParams<{ id: string; contactId: string }>();
  const { request } = useAuth();
  const canEdit = useCan('patients.edit');
  const url = `/api/patients/${encodeURIComponent(id)}/contacts/${encodeURIComponent(contactId)}`;
  const [contact, setContact] = useState<EmergencyContact | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canEdit) return;
    request<{ contact: EmergencyContact }>(url)
      .then((res) => setContact(res.contact))
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load contact.'));
  }, [url, canEdit, request]);

  if (!canEdit || !contact) {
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
      initial={contact}
      // The primary can't be switched off here; making another contact primary moves it.
      primaryLocked={contact.isPrimary}
      primaryNote={
        contact.isPrimary
          ? 'To change the primary contact, edit another contact and make it primary.'
          : 'Turning this on replaces the current primary contact.'
      }
      submitLabel="Save changes"
      onSubmit={async (body) => {
        await request(url, body, 'PUT');
        router.back();
      }}
    />
  );
}
