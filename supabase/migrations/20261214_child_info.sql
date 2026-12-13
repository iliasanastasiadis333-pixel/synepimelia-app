-- Child info ("Φάκελος παιδιού"): one row per case, readable and writable by both parents.

-- One row per case, so the app can upsert it.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'child_info_case_id_key'
  ) THEN
    ALTER TABLE child_info ADD CONSTRAINT child_info_case_id_key UNIQUE (case_id);
  END IF;
END $$;

-- Both parents can create the row (the update and select policies already exist).
DROP POLICY IF EXISTS "Parents can insert child info" ON child_info;
CREATE POLICY "Parents can insert child info" ON child_info
FOR INSERT WITH CHECK (
  case_id IN (
    SELECT id FROM cases
    WHERE auth.uid() = parent1_id OR auth.uid() = parent2_id
  )
);

GRANT SELECT, INSERT, UPDATE ON TABLE child_info TO authenticated;
