-- What makes the AI's suggestions fit. The employer describes the company in a few words.
ALTER TABLE companies ADD COLUMN about text NOT NULL DEFAULT '';

-- aim: what somebody wants from their work, in their own words. no: names of skills that they do not want suggested again.
-- side 'co' keeps only what a manager turned down for the company. Only the person who wrote it can read it.
CREATE TABLE tastes (
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  side       text NOT NULL CHECK (side IN ('me', 'co')),
  aim        text NOT NULL DEFAULT '',
  no         jsonb NOT NULL DEFAULT '[]',
  PRIMARY KEY (member_id, side)
);
CREATE INDEX ON tastes (user_id);
ALTER TABLE tastes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tastes FORCE ROW LEVEL SECURITY;
CREATE POLICY system  ON tastes USING (sys()) WITH CHECK (sys());
CREATE POLICY only_me ON tastes USING (user_id = usr() AND member_id = mem()) WITH CHECK (user_id = usr() AND member_id = mem());
