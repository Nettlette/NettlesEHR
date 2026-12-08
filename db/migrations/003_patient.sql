-- Patient demographics.
CREATE TABLE patient (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  first_name  text NOT NULL CHECK (btrim(first_name) <> ''),
  last_name   text NOT NULL CHECK (btrim(last_name) <> ''),
  birthdate   date NOT NULL,
  sex         text NOT NULL CHECK (sex IN ('male', 'female')),
  blood_type  text CHECK (blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  phone       text,
  email       text CHECK (position('@' in email) > 1),
  address     text,
  allergies   text[] NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- For looking patients up by name.
CREATE INDEX patient_name_idx ON patient (lower(last_name), lower(first_name));

-- Keep updated_at current on every edit.
CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER patient_set_updated_at
  BEFORE UPDATE ON patient
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
