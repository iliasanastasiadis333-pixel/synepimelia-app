-- Chat safety: report a message and block the other parent.
-- Both tables are only touched by the server (service_role), never by the browser.

CREATE TABLE IF NOT EXISTS message_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  message_id UUID NOT NULL,
  reporter_id UUID NOT NULL,
  reported_user_id UUID NOT NULL,
  reason TEXT NOT NULL,
  -- Copy of the text, so the report is still readable if the message is deleted.
  message_content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (message_id, reporter_id)
);

CREATE TABLE IF NOT EXISTS user_blocks (
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  blocker_id UUID NOT NULL,
  blocked_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (case_id, blocker_id, blocked_id)
);

ALTER TABLE message_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE message_reports, user_blocks TO service_role;

-- Messages are sent only through /api/messages/send, which enforces the block.
REVOKE INSERT ON TABLE messages FROM anon, authenticated;
