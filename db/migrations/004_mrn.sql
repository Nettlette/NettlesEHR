-- Medical record number: the patient id zero-padded to 6 digits (1 -> '000001').
-- Ids past 999999 are shown in full rather than truncated.
ALTER TABLE patient
  ADD COLUMN mrn text GENERATED ALWAYS AS (
    CASE WHEN id < 1000000 THEN lpad(id::text, 6, '0') ELSE id::text END
  ) STORED;

CREATE UNIQUE INDEX patient_mrn_key ON patient (mrn);
