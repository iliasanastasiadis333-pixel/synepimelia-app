-- Τρέχει μία φορά στο Supabase → SQL Editor, ΑΜΕΣΩΣ πριν ανέβει ο νέος κώδικας.
-- Μπορεί να ξανατρέξει χωρίς πρόβλημα.

-- 1. Κάρτα παιδιού: υγεία και νούμερα ρούχων.
ALTER TABLE child_info ADD COLUMN IF NOT EXISTS allergies TEXT;
ALTER TABLE child_info ADD COLUMN IF NOT EXISTS medications TEXT;
ALTER TABLE child_info ADD COLUMN IF NOT EXISTS clothing_size TEXT;
ALTER TABLE child_info ADD COLUMN IF NOT EXISTS shoe_size TEXT;

-- 2. Τηλέφωνα (γιατρός, σχολείο κ.λπ.): τα βλέπουν και τα αλλάζουν μόνο οι δύο γονείς.
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  contact_type VARCHAR(50) NOT NULL CHECK (contact_type IN ('pediatrician', 'school', 'tutor', 'other')),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Parents manage emergency contacts" ON emergency_contacts;
CREATE POLICY "Parents manage emergency contacts" ON emergency_contacts
FOR ALL
USING (case_id IN (SELECT id FROM cases WHERE auth.uid() = parent1_id OR auth.uid() = parent2_id))
WITH CHECK (case_id IN (SELECT id FROM cases WHERE auth.uid() = parent1_id OR auth.uid() = parent2_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE emergency_contacts TO authenticated, service_role;
GRANT SELECT ON TABLE child_info TO service_role;

-- 3. «Διαβάστηκε»: ο server γράφει μόνο την ώρα ανάγνωσης, τίποτα άλλο στο μήνυμα.
ALTER TABLE messages ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;
REVOKE UPDATE ON TABLE messages FROM anon, authenticated;
GRANT UPDATE (read_at) ON TABLE messages TO service_role;

-- 4. Ποσοστό του εξόδου που αναλογεί στον άλλο γονέα. Τα παλιά έξοδα μένουν 50%.
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS other_share SMALLINT NOT NULL DEFAULT 50;
ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_other_share_range;
ALTER TABLE expenses ADD CONSTRAINT expenses_other_share_range CHECK (other_share BETWEEN 0 AND 100);

-- 5. Προσωπικές σημειώσεις: τις βλέπει μόνο όποιος τις έγραψε. Περνούν μόνο από τον server.
CREATE TABLE IF NOT EXISTS journal_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  note_date DATE NOT NULL,
  content TEXT NOT NULL,
  photo_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_journal_notes_author ON journal_notes(case_id, author_id, note_date);
ALTER TABLE journal_notes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE journal_notes TO service_role;

-- 6. Υπενθύμιση την προηγούμενη μέρα για δραστηριότητες του παιδιού.
ALTER TABLE child_activities ADD COLUMN IF NOT EXISTS reminder BOOLEAN NOT NULL DEFAULT FALSE;

-- 7. Η εξαγωγή διαβάζει αυτούς τους πίνακες από τον server.
GRANT SELECT ON TABLE expenses, settlements, swap_requests, custody_periods, messages TO service_role;
