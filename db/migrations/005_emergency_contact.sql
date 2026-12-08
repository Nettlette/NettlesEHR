-- Emergency contacts for a patient. A patient can have several; at most one is primary.
CREATE TABLE emergency_contact (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_id    bigint NOT NULL REFERENCES patient (id) ON DELETE CASCADE,
  full_name     text NOT NULL CHECK (btrim(full_name) <> ''),
  phone         text NOT NULL CHECK (btrim(phone) <> ''),
  relationship  text,
  is_primary    boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX emergency_contact_patient_id_idx ON emergency_contact (patient_id);

-- Only one primary contact per patient.
CREATE UNIQUE INDEX emergency_contact_one_primary_idx
  ON emergency_contact (patient_id) WHERE is_primary;

CREATE TRIGGER emergency_contact_set_updated_at
  BEFORE UPDATE ON emergency_contact
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
