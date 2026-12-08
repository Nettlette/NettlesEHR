-- Permission roles. New accounts default to the least-privileged role.
-- What each role may do is defined in src/auth/permissions.ts.
ALTER TABLE users
  ADD COLUMN role text NOT NULL DEFAULT 'patient'
  CHECK (role IN ('admin', 'technician', 'patient'));
