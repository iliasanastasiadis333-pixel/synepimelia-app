-- Τρέχει μία φορά στο Supabase → SQL Editor, ΑΜΕΣΩΣ πριν ανέβει ο νέος κώδικας.
-- Μπορεί να ξανατρέξει χωρίς πρόβλημα.

-- 1. Έξοδα: ημερομηνία πληρωμής και φωτογραφία απόδειξης.
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS expense_date DATE;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS receipt_path TEXT;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE expenses TO service_role;
-- Τα έξοδα γράφονται πλέον μόνο από τον server, αλλιώς οι κανόνες παρακάμπτονται
-- (π.χ. ο άλλος γονέας θα μπορούσε να αλλάξει το ποσό).
DROP POLICY IF EXISTS "Users can create expenses" ON expenses;
DROP POLICY IF EXISTS "Parents can respond to expenses" ON expenses;

-- 2. Εξοφλήσεις: χρήματα που έδωσε ο ένας γονέας στον άλλο.
CREATE TABLE IF NOT EXISTS settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  from_id UUID NOT NULL REFERENCES auth.users(id),
  to_id UUID NOT NULL REFERENCES auth.users(id),
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  paid_on DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (from_id <> to_id)
);
CREATE INDEX IF NOT EXISTS idx_settlements_case ON settlements(case_id);
ALTER TABLE settlements ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE settlements TO service_role;

-- 3. Πρόγραμμα ανά δύο εβδομάδες: θέσεις 0–6 η μία εβδομάδα, 7–13 η άλλη.
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'custody_schedule'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%day_of_week%'
  LOOP
    EXECUTE format('ALTER TABLE custody_schedule DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE custody_schedule ADD CONSTRAINT custody_schedule_day_of_week_check CHECK (day_of_week BETWEEN 0 AND 13);
ALTER TABLE schedule_proposals DROP CONSTRAINT IF EXISTS schedule_proposals_days_check;
ALTER TABLE schedule_proposals ADD CONSTRAINT schedule_proposals_days_check CHECK (array_length(days, 1) IN (7, 14));

-- 4. Ώρα παράδοσης (συμφωνείται μαζί με το πρόγραμμα).
ALTER TABLE schedule_proposals ADD COLUMN IF NOT EXISTS handover_time TEXT;
CREATE TABLE IF NOT EXISTS custody_settings (
  case_id UUID PRIMARY KEY REFERENCES cases(id) ON DELETE CASCADE,
  handover_time TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE custody_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE custody_settings TO service_role;

-- 5. Γιορτές και διακοπές: περίοδοι που ισχύουν πάνω από το εβδομαδιαίο πρόγραμμα.
CREATE TABLE IF NOT EXISTS custody_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  parent_id UUID NOT NULL REFERENCES auth.users(id),
  proposed_by_id UUID NOT NULL REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'cancelled')),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS idx_custody_periods_case ON custody_periods(case_id);
ALTER TABLE custody_periods ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE custody_periods TO service_role;
