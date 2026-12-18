-- Τρέχει μία φορά στο Supabase → SQL Editor, ΑΜΕΣΩΣ πριν ανέβει ο νέος κώδικας.
-- Μπορεί να ξανατρέξει χωρίς πρόβλημα.

-- Δραστηριότητες του παιδιού: ή κάθε εβδομάδα (weekday: 0 = Δευτέρα ... 6 = Κυριακή),
-- ή για μία συγκεκριμένη ημέρα (activity_date). Δεν χρειάζονται έγκριση από τον άλλο γονέα.
CREATE TABLE IF NOT EXISTS child_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  weekday SMALLINT CHECK (weekday BETWEEN 0 AND 6),
  activity_date DATE,
  start_time TEXT,
  note TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((weekday IS NULL) <> (activity_date IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_child_activities_case ON child_activities(case_id);
-- Γράφονται και διαβάζονται μόνο από τον server (μετά από έλεγχο ότι ο χρήστης ανήκει στην υπόθεση).
ALTER TABLE child_activities ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE child_activities TO service_role;
