-- Onboarding: ο πρώτος γονιός δημιουργεί υπόθεση και παίρνει κωδικό πρόσκλησης.
-- Ο δεύτερος γονιός μπαίνει με τον κωδικό. Τρέξε το στο Supabase → SQL Editor.

-- 1) Προφίλ γονιού (όνομα και ρόλος)
CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('mother', 'father')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own profile select" ON profiles;
DROP POLICY IF EXISTS "own profile insert" ON profiles;
DROP POLICY IF EXISTS "own profile update" ON profiles;
CREATE POLICY "own profile select" ON profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own profile insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own profile update" ON profiles FOR UPDATE USING (auth.uid() = user_id);

-- 2) Η υπόθεση μπορεί να έχει μόνο έναν γονιό στην αρχή, και κωδικό πρόσκλησης
ALTER TABLE cases ALTER COLUMN parent2_id DROP NOT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;

-- 3) Δημιουργία κωδικού 6 χαρακτήρων (χωρίς μπερδεμένα γράμματα όπως 0/O, 1/I)
CREATE OR REPLACE FUNCTION generate_invite_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code TEXT;
  i INT;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..6 LOOP
      code := code || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM cases WHERE invite_code = code);
  END LOOP;
  RETURN code;
END;
$$;

-- 4) Ο πρώτος γονιός δημιουργεί υπόθεση
CREATE OR REPLACE FUNCTION create_case(p_child_name TEXT, p_child_dob DATE, p_full_name TEXT, p_role TEXT)
RETURNS cases
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  result cases;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Δεν είστε συνδεδεμένος.';
  END IF;

  IF EXISTS (SELECT 1 FROM cases WHERE parent1_id = uid OR parent2_id = uid) THEN
    RAISE EXCEPTION 'Υπάρχει ήδη υπόθεση για αυτόν τον λογαριασμό.';
  END IF;

  INSERT INTO profiles (user_id, full_name, role)
  VALUES (uid, p_full_name, p_role)
  ON CONFLICT (user_id) DO UPDATE SET full_name = EXCLUDED.full_name, role = EXCLUDED.role;

  INSERT INTO cases (parent1_id, child_name, child_dob, invite_code)
  VALUES (uid, p_child_name, p_child_dob, generate_invite_code())
  RETURNING * INTO result;

  RETURN result;
END;
$$;

-- 5) Ο δεύτερος γονιός μπαίνει με τον κωδικό
CREATE OR REPLACE FUNCTION join_case(p_code TEXT, p_full_name TEXT, p_role TEXT)
RETURNS cases
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  result cases;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Δεν είστε συνδεδεμένος.';
  END IF;

  IF EXISTS (SELECT 1 FROM cases WHERE parent1_id = uid OR parent2_id = uid) THEN
    RAISE EXCEPTION 'Υπάρχει ήδη υπόθεση για αυτόν τον λογαριασμό.';
  END IF;

  UPDATE cases
  SET parent2_id = uid, invite_code = NULL
  WHERE invite_code = upper(trim(p_code))
    AND parent2_id IS NULL
    AND parent1_id <> uid
  RETURNING * INTO result;

  IF result.id IS NULL THEN
    RAISE EXCEPTION 'Ο κωδικός δεν είναι σωστός ή η υπόθεση έχει ήδη δύο γονείς.';
  END IF;

  INSERT INTO profiles (user_id, full_name, role)
  VALUES (uid, p_full_name, p_role)
  ON CONFLICT (user_id) DO UPDATE SET full_name = EXCLUDED.full_name, role = EXCLUDED.role;

  RETURN result;
END;
$$;

-- Μόνο συνδεδεμένοι χρήστες μπορούν να καλέσουν τις συναρτήσεις
REVOKE EXECUTE ON FUNCTION create_case(TEXT, DATE, TEXT, TEXT) FROM anon;
REVOKE EXECUTE ON FUNCTION join_case(TEXT, TEXT, TEXT) FROM anon;
