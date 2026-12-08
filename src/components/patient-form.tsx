import { useState } from 'react';

import { AllergyList } from '@/components/allergy-list';
import { Button, ChoiceChips, ErrorMessage, FormScreen, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import {
  BLOOD_TYPES,
  isValidDate,
  parseAllergies,
  todayIso,
  type BloodType,
  type NewPatient,
  type Patient,
  type Sex,
} from '@/lib/patients';

const SEX_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

const UNKNOWN = 'unknown';
const BLOOD_OPTIONS = [...BLOOD_TYPES.map((t) => ({ value: t, label: t })), { value: UNKNOWN, label: 'Unknown' }] as const;

/**
 * Patient details form, used by both "New patient" (no initial values) and "Edit patient".
 * onSubmit should throw an Error with a user-facing message if saving fails.
 */
export function PatientForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Patient;
  submitLabel: string;
  onSubmit: (patient: NewPatient) => Promise<void>;
}) {
  const [firstName, setFirstName] = useState(initial?.firstName ?? '');
  const [lastName, setLastName] = useState(initial?.lastName ?? '');
  const [birthdate, setBirthdate] = useState(initial?.birthdate ?? '');
  const [sex, setSex] = useState<Sex | ''>(initial?.sex ?? '');
  const [bloodType, setBloodType] = useState<BloodType | typeof UNKNOWN>(initial?.bloodType ?? UNKNOWN);
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [allergyText, setAllergyText] = useState(initial?.allergies.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const allergies = parseAllergies(allergyText);

  async function save() {
    setError(null);
    if (!firstName.trim() || !lastName.trim()) return setError('First and last name are required.');
    if (!isValidDate(birthdate)) return setError('Enter the birthdate as YYYY-MM-DD, e.g. 1990-04-12.');
    if (birthdate > todayIso()) return setError("Birthdate can't be in the future.");
    if (!sex) return setError('Choose a sex.');

    setSaving(true);
    try {
      await onSubmit({
        firstName,
        lastName,
        birthdate,
        sex,
        bloodType: bloodType === UNKNOWN ? null : bloodType,
        phone,
        email,
        address,
        allergies,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the patient.');
      setSaving(false);
    }
  }

  return (
    <FormScreen>
      <TextField label="First name *" value={firstName} onChangeText={setFirstName} autoCapitalize="words" autoComplete="off" />
      <TextField label="Last name *" value={lastName} onChangeText={setLastName} autoCapitalize="words" autoComplete="off" />
      <TextField
        label="Birthdate *"
        value={birthdate}
        onChangeText={setBirthdate}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <ChoiceChips label="Sex *" options={SEX_OPTIONS} value={sex || null} onChange={setSex} />
      <ChoiceChips label="Blood type" options={BLOOD_OPTIONS} value={bloodType} onChange={setBloodType} />
      <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="off" />
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="off" />
      <TextField
        label="Address"
        value={address}
        onChangeText={setAddress}
        autoCapitalize="words"
        autoComplete="off"
        multiline
        numberOfLines={2}
      />
      <TextField
        label="Allergies"
        value={allergyText}
        onChangeText={setAllergyText}
        placeholder="Separate with commas, e.g. penicillin, latex"
      />
      <AllergyList allergies={allergies} />
      <ThemedText type="small" themeColor="textSecondary">
        * Required
      </ThemedText>
      <ErrorMessage message={error} />
      <Button title={submitLabel} onPress={save} loading={saving} />
    </FormScreen>
  );
}
