-- Τρέχει μία φορά στο Supabase → SQL Editor. Μπορεί να ξανατρέξει χωρίς πρόβλημα.

-- 1. Ημερολόγιο και ανταλλαγές (ό,τι είχε το 20261216_swaps_calendar.sql, για να φτάνει ένα αρχείο).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE custody_schedule, swap_requests TO service_role;
GRANT SELECT ON TABLE cases, profiles TO service_role;
DROP TRIGGER IF EXISTS swap_approval_trigger ON swap_requests;

-- 2. Προτάσεις για νέο εβδομαδιαίο πρόγραμμα, που εγκρίνει ο άλλος γονέας.
CREATE TABLE IF NOT EXISTS schedule_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  proposed_by_id UUID NOT NULL REFERENCES auth.users(id),
  days UUID[] NOT NULL CHECK (array_length(days, 1) = 7), -- 7 ημέρες, από Δευτέρα
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'cancelled')),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_pending_proposal ON schedule_proposals(case_id) WHERE status = 'pending';
-- Χωρίς policies: τον πίνακα τον διαβάζει και τον γράφει μόνο ο server.
ALTER TABLE schedule_proposals ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE schedule_proposals TO service_role;

-- 3. Ο αιτών μπορεί να ακυρώσει το αίτημά του.
ALTER TABLE swap_requests DROP CONSTRAINT IF EXISTS swap_requests_status_check;
ALTER TABLE swap_requests ADD CONSTRAINT swap_requests_status_check
  CHECK (status IN ('pending', 'approved', 'declined', 'withdrawn', 'cancelled'));

-- 4. Οι ανταλλαγές γράφονται μόνο από τον server, αλλιώς οι κανόνες παρακάμπτονται.
DROP POLICY IF EXISTS "Users can create swap requests" ON swap_requests;
DROP POLICY IF EXISTS "Users can update swap requests" ON swap_requests;

-- 5. Έξοδα μόνο με θετικό ποσό (NOT VALID: δεν ελέγχει όσα έχουν ήδη καταχωριστεί).
ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_amount_positive;
ALTER TABLE expenses ADD CONSTRAINT expenses_amount_positive CHECK (amount > 0) NOT VALID;

-- 6. Φωτογραφίες και φωνητικά στη συνομιλία. Τα αρχεία είναι ιδιωτικά: τα ανεβάζει
--    και δίνει προσωρινούς συνδέσμους μόνο ο server.
ALTER TABLE messages ADD COLUMN IF NOT EXISTS attachment_path TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS attachment_type TEXT;
ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_attachment_type_check;
ALTER TABLE messages ADD CONSTRAINT messages_attachment_type_check CHECK (attachment_type IN ('image', 'audio'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('chat-files', 'chat-files', false, 4194304, ARRAY['image/jpeg', 'audio/webm', 'audio/mp4', 'audio/ogg'])
ON CONFLICT (id) DO UPDATE
SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 7. Συσκευές που δέχονται ειδοποιήσεις. Χωρίς policies: μόνο ο server.
CREATE TABLE IF NOT EXISTS device_tokens (
  token TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_device_tokens_user ON device_tokens(user_id);
ALTER TABLE device_tokens ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE device_tokens TO service_role;
GRANT SELECT, INSERT, DELETE ON TABLE messages TO service_role;
