-- Τρέχει μία φορά στο Supabase → SQL Editor. Μπορεί να ξανατρέξει χωρίς πρόβλημα.

-- Άμεσα μηνύματα: ο πίνακας messages μπαίνει στη δημοσίευση του Realtime, ώστε η
-- συνομιλία να ειδοποιείται αμέσως για κάθε νέο μήνυμα. Ποιος βλέπει τι το ορίζει
-- όπως πριν το RLS του πίνακα.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;

-- Έλεγχος: πρέπει να βγει μία γραμμή με το messages.
SELECT tablename FROM pg_publication_tables WHERE pubname = 'supabase_realtime';
