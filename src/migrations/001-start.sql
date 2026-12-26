-- LiveSkill database, first version.
-- Two rules are enforced here, not only in the website's code:
--   1. A company can never read another company's rows, and a manager can never read an employee's private rows.
--   2. A proof is confirmed only by someone else who already has at least that level.

-- Who is asking. The server sets these at the start of every transaction (see src/db.js).
CREATE FUNCTION sys()  RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.sys', true), '') = 'on' $$;
CREATE FUNCTION usr()  RETURNS uuid    LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.user', true), '')::uuid $$;
CREATE FUNCTION mem()  RETURNS uuid    LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.member', true), '')::uuid $$;
CREATE FUNCTION co()   RETURNS uuid    LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.company', true), '')::uuid $$;
CREATE FUNCTION boss() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.manager', true), '') = 'on' $$;
CREATE FUNCTION today() RETURNS date   LANGUAGE sql STABLE AS $$ SELECT (now() AT TIME ZONE 'Europe/Athens')::date $$;

-- ---------- people who sign in ----------
CREATE TABLE users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  login       text NOT NULL UNIQUE,            -- email in small letters, or a phone number like +306912345678
  email       text,                            -- empty for people who sign in with a phone number
  name        text NOT NULL,
  password    text NOT NULL,
  lang        text NOT NULL DEFAULT 'el' CHECK (lang IN ('el', 'en')),
  verified_at timestamptz,
  ai_ok_at    timestamptz,                     -- when the person agreed to live AI answers
  prefs       jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE companies (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  type        text NOT NULL CHECK (type IN ('con', 'soft')),
  sandbox     boolean NOT NULL DEFAULT false,  -- the invented team that visitors try; deleted after a day
  badge_name  boolean NOT NULL DEFAULT false,  -- may badges show the company's name?
  ai          boolean NOT NULL DEFAULT true,   -- may employees use live AI answers?
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE members (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  user_id     uuid REFERENCES users ON DELETE SET NULL,
  name        text NOT NULL,
  title       text NOT NULL DEFAULT '',
  email       text,                            -- where the invitation goes
  manager     boolean NOT NULL DEFAULT false,
  owner       boolean NOT NULL DEFAULT false,
  key         text,                            -- only for the invented team
  invited_at  timestamptz,
  joined_at   timestamptz,
  left_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, user_id)
);
CREATE INDEX ON members (user_id);

CREATE TABLE sessions (
  id         text PRIMARY KEY,                 -- a fingerprint of the cookie, never the cookie itself
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  member_id  uuid REFERENCES members ON DELETE SET NULL,
  agent      text,
  created_at timestamptz NOT NULL DEFAULT now(),
  seen_at    timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX ON sessions (user_id);

-- One-time links: confirm an email, set a new password, join a company, link a Slack or Teams account
CREATE TABLE tokens (
  id         text PRIMARY KEY,
  kind       text NOT NULL CHECK (kind IN ('verify', 'reset', 'invite', 'link', 'slack')),
  user_id    uuid REFERENCES users ON DELETE CASCADE,
  member_id  uuid REFERENCES members ON DELETE CASCADE,
  data       jsonb NOT NULL DEFAULT '{}',
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON tokens (member_id);

-- ---------- skills and levels ----------
CREATE TABLE skills (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  key         text,                            -- which ready skill it came from; empty for the company's own
  name_el     text NOT NULL,
  name_en     text NOT NULL,
  good_el     text NOT NULL DEFAULT '',        -- what a good proof looks like
  good_en     text NOT NULL DEFAULT '',
  safe_el     text NOT NULL DEFAULT '',        -- safety note shown with practice tasks
  safe_en     text NOT NULL DEFAULT '',
  need        smallint NOT NULL DEFAULT 2 CHECK (need BETWEEN 1 AND 20),
  tech        boolean NOT NULL DEFAULT true,   -- false for the six shared skills
  pos         int NOT NULL DEFAULT 0,
  archived_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON skills (company_id);

-- start: the company's starting estimate. proof: the highest confirmed proof, kept up to date by a trigger.
CREATE TABLE levels (
  company_id  uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  member_id   uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  skill_id    uuid NOT NULL REFERENCES skills ON DELETE CASCADE,
  start       smallint CHECK (start BETWEEN 0 AND 3),
  proof       smallint CHECK (proof BETWEEN 1 AND 3),
  level       smallint GENERATED ALWAYS AS (greatest(start, proof)) STORED,
  PRIMARY KEY (member_id, skill_id)
);
CREATE INDEX ON levels (company_id, skill_id);

-- ---------- proofs ----------
CREATE TABLE proofs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  member_id   uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  skill_id    uuid NOT NULL REFERENCES skills ON DELETE CASCADE,
  kind        text NOT NULL,
  level       smallint NOT NULL CHECK (level BETWEEN 1 AND 3),
  note        text NOT NULL DEFAULT '',
  ref         text NOT NULL DEFAULT '',        -- short label, such as "GitHub, PR 236"
  link        text NOT NULL DEFAULT '',
  source      text NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'slack', 'teams')),
  sent_at     timestamptz NOT NULL DEFAULT now(),
  ask_id      uuid REFERENCES members ON DELETE SET NULL,   -- who was asked; empty means anyone who has the level
  state       text NOT NULL DEFAULT 'wait' CHECK (state IN ('wait', 'ok', 'back', 'void')),
  by_id       uuid REFERENCES members ON DELETE SET NULL,
  by_name     text NOT NULL DEFAULT '',        -- kept as text, so the audit file stays complete when someone leaves
  by_title    text NOT NULL DEFAULT '',
  answered_at timestamptz,
  feedback    text NOT NULL DEFAULT '',
  void_name   text NOT NULL DEFAULT '',
  void_at     timestamptz,
  void_reason text NOT NULL DEFAULT '',
  nudged_at   timestamptz
);
CREATE INDEX ON proofs (company_id, state, sent_at);
CREATE INDEX ON proofs (member_id, skill_id);

CREATE TABLE files (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  proof_id   uuid REFERENCES proofs ON DELETE CASCADE,
  name       text NOT NULL,
  mime       text NOT NULL,
  size       int NOT NULL,
  data       bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON files (proof_id);

-- ---------- goals ----------
CREATE TABLE goals (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  skill_id   uuid NOT NULL REFERENCES skills ON DELETE CASCADE,
  level      smallint NOT NULL CHECK (level BETWEEN 1 AND 3),
  due        date NOT NULL,
  how        text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  reached_at timestamptz,
  dropped_at timestamptz
);
CREATE INDEX ON goals (company_id);
CREATE INDEX ON goals (member_id, skill_id);

CREATE TABLE team_goals (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  skill_id   uuid NOT NULL REFERENCES skills ON DELETE CASCADE,
  people     smallint NOT NULL CHECK (people BETWEEN 1 AND 100),
  level      smallint NOT NULL DEFAULT 2 CHECK (level BETWEEN 1 AND 3),
  due        date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reached_at timestamptz,
  dropped_at timestamptz
);
CREATE INDEX ON team_goals (company_id);

-- ---------- certificates ----------
CREATE TABLE certs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  name       text NOT NULL,
  issued     date,
  expires    date,                             -- empty: never expires
  renew      boolean NOT NULL DEFAULT false,   -- a licence that the law asks to renew
  kept       text NOT NULL DEFAULT '',         -- where the paper is kept
  created_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz
);
CREATE INDEX ON certs (company_id);
CREATE INDEX ON certs (expires) WHERE removed_at IS NULL;

CREATE TABLE cert_reminders (
  cert_id uuid NOT NULL REFERENCES certs ON DELETE CASCADE,
  expires date NOT NULL,
  days    smallint NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cert_id, expires, days)
);

-- ---------- badges ----------
CREATE TABLE badges (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token        text NOT NULL UNIQUE,           -- the end of the public address
  company_id   uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  member_id    uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  skill_id     uuid REFERENCES skills ON DELETE SET NULL,
  person       text NOT NULL,
  skill_el     text NOT NULL,
  skill_en     text NOT NULL,
  level        smallint NOT NULL CHECK (level BETWEEN 2 AND 3),
  confirmed_on date NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  revoked_at   timestamptz
);

-- ---------- the coach (private) ----------
CREATE TABLE coach (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  question   text NOT NULL,
  answer     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON coach (user_id, id);

-- ---------- messages that leave the website ----------
CREATE TABLE outbox (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key        text UNIQUE,                      -- the same reminder can never be written twice
  company_id uuid REFERENCES companies ON DELETE CASCADE,
  user_id    uuid REFERENCES users ON DELETE CASCADE,
  channel    text NOT NULL CHECK (channel IN ('email', 'slack', 'teams', 'push')),
  address    text NOT NULL,
  subject    text NOT NULL DEFAULT '',
  body       jsonb NOT NULL,
  state      text NOT NULL DEFAULT 'wait' CHECK (state IN ('wait', 'sent', 'failed', 'off')),
  tries      smallint NOT NULL DEFAULT 0,
  error      text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  next_at    timestamptz NOT NULL DEFAULT now(),
  sent_at    timestamptz
);
CREATE INDEX ON outbox (next_at) WHERE state = 'wait';

CREATE TABLE phones (                          -- phones and computers that asked for notifications
  endpoint   text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON phones (user_id);

CREATE TABLE news (                            -- what a phone notification says; fetched by the phone itself
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  title      text NOT NULL,
  body       text NOT NULL,
  url        text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  shown_at   timestamptz
);
CREATE INDEX ON news (user_id, id);

-- ---------- Slack and Teams ----------
CREATE TABLE integrations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('slack', 'teams')),
  ext_id     text NOT NULL,                    -- the Slack workspace, or the Teams bot's app id
  name       text NOT NULL DEFAULT '',
  secret     text NOT NULL,                    -- encrypted with SECRET_KEY
  data       jsonb NOT NULL DEFAULT '{}',
  broken_at  timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, ext_id),
  UNIQUE (company_id, kind)
);

CREATE TABLE ext_users (                       -- which Slack or Teams person is which member
  kind       text NOT NULL CHECK (kind IN ('slack', 'teams')),
  ext_team   text NOT NULL,
  ext_user   text NOT NULL,
  member_id  uuid NOT NULL REFERENCES members ON DELETE CASCADE,
  data       jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, ext_team, ext_user)
);
CREATE INDEX ON ext_users (member_id);

-- ---------- history and settings ----------
CREATE TABLE history (                         -- who changed what, for the auditor
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies ON DELETE CASCADE,
  actor      text NOT NULL,
  text_el    text NOT NULL,
  text_en    text NOT NULL,
  at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON history (company_id, id);

CREATE TABLE settings (key text PRIMARY KEY, value jsonb NOT NULL);

-- ---------- levels follow the confirmed proofs ----------
-- The functions below switch to system rights (app.sys) while they work and put the old value back at the end.
CREATE FUNCTION relevel(m uuid, s uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE c uuid; p smallint; n smallint; old text := coalesce(current_setting('app.sys', true), '');
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  SELECT company_id INTO c FROM members WHERE id = m;
  IF c IS NULL OR NOT EXISTS (SELECT 1 FROM skills WHERE id = s) THEN PERFORM set_config('app.sys', old, true); RETURN; END IF;
  SELECT max(level) INTO p FROM proofs WHERE member_id = m AND skill_id = s AND state = 'ok';
  INSERT INTO levels (company_id, member_id, skill_id, proof) VALUES (c, m, s, p)
    ON CONFLICT (member_id, skill_id) DO UPDATE SET proof = excluded.proof;
  DELETE FROM levels WHERE member_id = m AND skill_id = s AND start IS NULL AND proof IS NULL;
  SELECT level INTO n FROM levels WHERE member_id = m AND skill_id = s;
  UPDATE goals SET reached_at = now()  WHERE member_id = m AND skill_id = s AND reached_at IS NULL     AND dropped_at IS NULL AND level <= coalesce(n, 0);
  UPDATE goals SET reached_at = NULL   WHERE member_id = m AND skill_id = s AND reached_at IS NOT NULL AND dropped_at IS NULL AND level >  coalesce(n, 0);
  UPDATE team_goals g SET reached_at = CASE WHEN x.enough THEN coalesce(g.reached_at, now()) END
    FROM (SELECT t.id, (SELECT count(*) FROM levels l JOIN members k ON k.id = l.member_id WHERE l.skill_id = t.skill_id AND l.level >= t.level AND k.left_at IS NULL) >= t.people AS enough
          FROM team_goals t WHERE t.skill_id = s AND t.dropped_at IS NULL) x
    WHERE g.id = x.id AND (g.reached_at IS NOT NULL) <> x.enough;
  PERFORM set_config('app.sys', old, true);
END $$;

CREATE FUNCTION proof_changed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN PERFORM relevel(OLD.member_id, OLD.skill_id); RETURN NULL; END IF;
  PERFORM relevel(NEW.member_id, NEW.skill_id);
  RETURN NULL;
END $$;
CREATE TRIGGER proof_changed AFTER INSERT OR UPDATE OF state OR DELETE ON proofs FOR EACH ROW EXECUTE FUNCTION proof_changed();

CREATE FUNCTION start_changed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
BEGIN PERFORM relevel(NEW.member_id, NEW.skill_id); RETURN NULL; END $$;
CREATE TRIGGER start_changed AFTER INSERT OR UPDATE OF start ON levels FOR EACH ROW
  WHEN (pg_trigger_depth() = 0) EXECUTE FUNCTION start_changed();

-- The rule of LiveSkill: someone else confirms, and already had at least that level.
CREATE FUNCTION proof_rule() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old_sys text := coalesce(current_setting('app.sys', true), ''); fine boolean;
BEGIN
  IF NEW.state IN ('ok', 'back') AND (TG_OP = 'INSERT' OR OLD.state <> NEW.state) THEN
    IF NEW.by_id IS NULL OR NEW.by_id = NEW.member_id OR (old_sys <> 'on' AND NEW.by_id IS DISTINCT FROM mem()) THEN
      RAISE EXCEPTION 'someone else must confirm' USING ERRCODE = 'LS001'; END IF;
    PERFORM set_config('app.sys', 'on', true);
    SELECT EXISTS (SELECT 1 FROM levels l JOIN members m ON m.id = l.member_id
                   WHERE l.member_id = NEW.by_id AND l.skill_id = NEW.skill_id AND l.level >= NEW.level AND m.company_id = NEW.company_id AND m.left_at IS NULL) INTO fine;
    PERFORM set_config('app.sys', old_sys, true);
    IF NOT fine THEN RAISE EXCEPTION 'the colleague does not have this level' USING ERRCODE = 'LS002'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER proof_rule BEFORE INSERT OR UPDATE ON proofs FOR EACH ROW EXECUTE FUNCTION proof_rule();

-- Rows that point to a person or a skill must stay inside one company
CREATE FUNCTION same_company() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE r jsonb := to_jsonb(NEW); x uuid; old_sys text := coalesce(current_setting('app.sys', true), ''); fine boolean := true;
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  FOREACH x IN ARRAY ARRAY[(r->>'member_id')::uuid, (r->>'ask_id')::uuid, (r->>'by_id')::uuid] LOOP
    fine := fine AND (x IS NULL OR EXISTS (SELECT 1 FROM members WHERE id = x AND company_id = NEW.company_id));
  END LOOP;
  x := (r->>'skill_id')::uuid;
  fine := fine AND (x IS NULL OR EXISTS (SELECT 1 FROM skills WHERE id = x AND company_id = NEW.company_id));
  PERFORM set_config('app.sys', old_sys, true);
  IF NOT fine THEN RAISE EXCEPTION 'row of another company' USING ERRCODE = 'LS003'; END IF;
  RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['levels', 'proofs', 'goals', 'team_goals', 'certs', 'badges'] LOOP
    EXECUTE format('CREATE TRIGGER same_company BEFORE INSERT OR UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION same_company()', t);
  END LOOP;
END $$;

-- A file belongs to a proof of the same person
CREATE FUNCTION file_rule() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old_sys text := coalesce(current_setting('app.sys', true), ''); fine boolean;
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  fine := EXISTS (SELECT 1 FROM members WHERE id = NEW.member_id AND company_id = NEW.company_id)
    AND (NEW.proof_id IS NULL OR EXISTS (SELECT 1 FROM proofs WHERE id = NEW.proof_id AND member_id = NEW.member_id AND company_id = NEW.company_id));
  PERFORM set_config('app.sys', old_sys, true);
  IF NOT fine THEN RAISE EXCEPTION 'row of another company' USING ERRCODE = 'LS003'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER file_rule BEFORE INSERT OR UPDATE ON files FOR EACH ROW EXECUTE FUNCTION file_rule();

-- Who in the company can confirm what. Employees may ask this, although they cannot read each other's levels.
CREATE FUNCTION can_confirm() RETURNS TABLE (skill_id uuid, member_id uuid, level smallint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
#variable_conflict use_column
DECLARE old_sys text := coalesce(current_setting('app.sys', true), '');
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  RETURN QUERY SELECT l.skill_id, l.member_id, l.level FROM levels l JOIN members m ON m.id = l.member_id
    WHERE l.company_id = co() AND m.left_at IS NULL AND l.level >= 1;
  PERFORM set_config('app.sys', old_sys, true);
END $$;

-- ---------- who may read and write which rows ----------
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['users','companies','members','sessions','tokens','skills','levels','proofs','files','goals','team_goals','certs','cert_reminders','badges','coach','outbox','phones','news','integrations','ext_users','history','settings'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY system ON %I USING (sys()) WITH CHECK (sys())', t);
  END LOOP;
END $$;

CREATE POLICY own_company   ON companies  FOR SELECT USING (id = co());
CREATE POLICY boss_company  ON companies  FOR UPDATE USING (id = co() AND boss()) WITH CHECK (id = co());
CREATE POLICY see           ON members    FOR SELECT USING (company_id = co());
CREATE POLICY boss_adds     ON members    FOR INSERT WITH CHECK (company_id = co() AND boss());
CREATE POLICY boss_edits    ON members    FOR UPDATE USING (company_id = co() AND (boss() OR id = mem())) WITH CHECK (company_id = co() AND (boss() OR NOT (manager OR owner)));
CREATE POLICY see           ON skills     FOR SELECT USING (company_id = co());
CREATE POLICY boss_writes   ON skills     USING (company_id = co() AND boss()) WITH CHECK (company_id = co() AND boss());
CREATE POLICY see           ON levels     FOR SELECT USING (company_id = co() AND (boss() OR member_id = mem()));
CREATE POLICY boss_writes   ON levels     USING (company_id = co() AND boss()) WITH CHECK (company_id = co() AND boss());

-- A waiting proof is seen only by its sender and by whoever may confirm it. A manager sees it once it is confirmed.
CREATE POLICY see           ON proofs     FOR SELECT USING (company_id = co() AND (
    member_id = mem() OR by_id = mem() OR (state IN ('ok', 'void') AND boss())
    OR (state = 'wait' AND (ask_id = mem() OR (ask_id IS NULL AND EXISTS (
         SELECT 1 FROM levels l WHERE l.member_id = mem() AND l.skill_id = proofs.skill_id AND l.level >= proofs.level))))));
CREATE POLICY send          ON proofs     FOR INSERT WITH CHECK (company_id = co() AND member_id = mem() AND state = 'wait');
CREATE POLICY answer        ON proofs     FOR UPDATE USING (company_id = co()) WITH CHECK (company_id = co());
CREATE POLICY take_back     ON proofs     FOR DELETE USING (company_id = co() AND member_id = mem() AND state IN ('wait', 'back'));

CREATE POLICY see           ON files      FOR SELECT USING (company_id = co() AND (member_id = mem() OR EXISTS (SELECT 1 FROM proofs p WHERE p.id = proof_id)));
CREATE POLICY send          ON files      FOR INSERT WITH CHECK (company_id = co() AND member_id = mem());
CREATE POLICY attach        ON files      FOR UPDATE USING (company_id = co() AND member_id = mem()) WITH CHECK (company_id = co() AND member_id = mem());

CREATE POLICY see           ON goals      FOR SELECT USING (company_id = co() AND (boss() OR member_id = mem()));
CREATE POLICY own           ON goals      USING (company_id = co() AND member_id = mem()) WITH CHECK (company_id = co() AND member_id = mem());
CREATE POLICY see           ON team_goals FOR SELECT USING (company_id = co());
CREATE POLICY boss_writes   ON team_goals USING (company_id = co() AND boss()) WITH CHECK (company_id = co() AND boss());
CREATE POLICY own_or_boss          ON certs      USING (company_id = co() AND (boss() OR member_id = mem())) WITH CHECK (company_id = co() AND (boss() OR member_id = mem()));
CREATE POLICY own_or_boss          ON cert_reminders FOR SELECT USING (EXISTS (SELECT 1 FROM certs c WHERE c.id = cert_id));
CREATE POLICY own           ON badges     USING (company_id = co() AND member_id = mem()) WITH CHECK (company_id = co() AND member_id = mem());
CREATE POLICY only_me       ON coach      USING (user_id = usr()) WITH CHECK (user_id = usr() AND member_id = mem());
CREATE POLICY boss_reads    ON history    FOR SELECT USING (company_id = co() AND boss());
CREATE POLICY writes        ON history    FOR INSERT WITH CHECK (company_id = co());
