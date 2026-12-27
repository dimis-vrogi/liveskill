-- One code a person keeps on paper, to get back in without email. Only its fingerprint is stored, and it works once.
ALTER TABLE users ADD COLUMN recovery text;
-- A private address that Google Calendar, Outlook or Apple Calendar reads. Only its fingerprint is stored.
CREATE TABLE feeds (
  id         text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  side       text NOT NULL CHECK (side IN ('me', 'co')),      -- my own dates, or the whole company's
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, member_id, side)
);
CREATE INDEX ON feeds (member_id);
ALTER TABLE feeds ENABLE ROW LEVEL SECURITY;
ALTER TABLE feeds FORCE ROW LEVEL SECURITY;
CREATE POLICY system ON feeds USING (sys()) WITH CHECK (sys());
