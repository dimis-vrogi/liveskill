-- A third kind of company: project and construction management.
ALTER TABLE companies DROP CONSTRAINT companies_type_check;
ALTER TABLE companies ADD CONSTRAINT companies_type_check CHECK (type IN ('pm', 'con', 'soft'));

-- The plan: things to do that somebody accepted from the suggestions or wrote themselves.
-- side 'me' is one person's own plan, and nobody else can read it. side 'co' is the company's, for its managers.
CREATE TABLE steps (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,   -- whose plan it is, or who added it to the company's
  side       text NOT NULL CHECK (side IN ('me', 'co')),
  skill_id   uuid REFERENCES skills ON DELETE SET NULL,
  text       text NOT NULL,
  wish       text NOT NULL DEFAULT '',          -- a skill that an employee asked the company to add to its list
  course     text NOT NULL DEFAULT '',          -- the address of a free course on our list, if the step is to take one
  due        date,
  done_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON steps (company_id, side);
CREATE INDEX ON steps (member_id);

-- The last answer that the AI gave to somebody, so that it is still there tomorrow. Only the person who asked can read it.
CREATE TABLE tips (
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  side       text NOT NULL CHECK (side IN ('me', 'co')),
  asked      text NOT NULL DEFAULT '',
  months     smallint NOT NULL DEFAULT 3,
  data       jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, side)
);
CREATE INDEX ON tips (user_id);

CREATE TRIGGER same_company BEFORE INSERT OR UPDATE ON steps FOR EACH ROW EXECUTE FUNCTION same_company();
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['steps', 'tips'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY system ON %I USING (sys()) WITH CHECK (sys())', t);
  END LOOP;
END $$;
CREATE POLICY own         ON steps USING (side = 'me' AND company_id = co() AND member_id = mem()) WITH CHECK (side = 'me' AND company_id = co() AND member_id = mem());
CREATE POLICY boss_writes ON steps USING (side = 'co' AND company_id = co() AND boss()) WITH CHECK (side = 'co' AND company_id = co() AND boss());
CREATE POLICY only_me     ON tips  USING (user_id = usr() AND member_id = mem()) WITH CHECK (user_id = usr() AND member_id = mem());
