-- Λίστα ενδιαφερομένων για τη δοκιμαστική έκδοση (φόρμα στην αρχική του site).
-- Μπορεί να ξανατρέξει χωρίς πρόβλημα.
-- Το RLS είναι ανοιχτό και δεν υπάρχει καμία πολιτική: το σύστημα δεν επιτρέπει σε κανέναν
-- να τον διαβάσει από την εφαρμογή. Γράφει μόνο ο server (service role), διαβάζεις εσύ από το Supabase.
CREATE TABLE IF NOT EXISTS public.tester_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  invited_at timestamptz,
  CONSTRAINT tester_signups_email_format CHECK (char_length(email) BETWEEN 6 AND 254 AND email = lower(email))
);

CREATE UNIQUE INDEX IF NOT EXISTS tester_signups_email_key ON public.tester_signups (email);

ALTER TABLE public.tester_signups ENABLE ROW LEVEL SECURITY;

-- Ο server (service_role) χρειάζεται ρητό δικαίωμα, όπως και στους άλλους πίνακες.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tester_signups TO service_role;

-- Έλεγχος: πρέπει να βγει rowsecurity = true.
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'tester_signups';
