-- The hierarchy. Everyone reports to one person, up to the employer who created the company.
-- A person sees themselves and whoever is below them. Upwards they see only a name and a job title. Sideways they see nobody.
--   owner:   the employer, sees everyone.
--   manager: a partner or HR person to whom the employer gave full access. Sees everyone except the employer and others like them.
--   anyone with people below: a supervisor, sees those people and the people below them.

ALTER TABLE members ADD COLUMN lead_id uuid REFERENCES members ON DELETE SET NULL;
CREATE INDEX ON members (lead_id);
SELECT set_config('app.sys', 'on', true);
UPDATE members m SET lead_id = o.id FROM members o WHERE o.company_id = m.company_id AND o.owner AND NOT m.owner;

-- Whoever is below somebody, and whoever is above them. full: count the right to see everyone too
CREATE FUNCTION below_of(who uuid, full_access boolean) RETURNS uuid[]
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old text := coalesce(current_setting('app.sys', true), ''); x members; out uuid[];
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  SELECT * INTO x FROM members WHERE id = who AND left_at IS NULL;
  IF x.id IS NOT NULL THEN
    WITH RECURSIVE tree AS (SELECT id FROM members WHERE lead_id = who UNION SELECT m.id FROM members m JOIN tree ON m.lead_id = tree.id)
    SELECT array_agg(id) INTO out FROM (SELECT id FROM tree UNION
      SELECT id FROM members WHERE company_id = x.company_id AND full_access AND (x.owner OR (x.manager AND NOT owner AND NOT manager))) y WHERE id <> who;
  END IF;
  PERFORM set_config('app.sys', old, true);
  RETURN coalesce(out, '{}');
END $$;
CREATE FUNCTION above_of(who uuid) RETURNS uuid[]
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old text := coalesce(current_setting('app.sys', true), ''); x members; out uuid[];
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  SELECT * INTO x FROM members WHERE id = who;
  WITH RECURSIVE up AS (SELECT x.lead_id AS id UNION SELECT m.lead_id FROM members m JOIN up ON m.id = up.id)
  SELECT array_agg(m.id) INTO out FROM members m WHERE m.company_id = x.company_id AND m.left_at IS NULL AND m.id <> who
    AND (m.id IN (SELECT id FROM up) OR (m.manager AND NOT x.manager AND NOT x.owner));
  PERFORM set_config('app.sys', old, true);
  RETURN coalesce(out, '{}');
END $$;

-- The two lists of whoever is asking, worked out once at the start of every transaction
CREATE FUNCTION below() RETURNS uuid[] LANGUAGE sql STABLE AS $$ SELECT coalesce(string_to_array(nullif(current_setting('app.below', true), ''), ',')::uuid[], '{}') $$;
CREATE FUNCTION above() RETURNS uuid[] LANGUAGE sql STABLE AS $$ SELECT coalesce(string_to_array(nullif(current_setting('app.above', true), ''), ',')::uuid[], '{}') $$;
CREATE FUNCTION top()   RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.owner', true), '') = 'on' $$;
CREATE FUNCTION look() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old text := coalesce(current_setting('app.sys', true), ''); x members;
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  SELECT * INTO x FROM members WHERE id = mem() AND company_id = co() AND left_at IS NULL;
  PERFORM set_config('app.sys', old, true);
  PERFORM set_config('app.owner', CASE WHEN x.owner AND boss() THEN 'on' ELSE '' END, true);
  PERFORM set_config('app.below', CASE WHEN x.id IS NULL THEN '' ELSE array_to_string(below_of(x.id, boss()), ',') END, true);
  PERFORM set_config('app.above', CASE WHEN x.id IS NULL THEN '' ELSE array_to_string(above_of(x.id), ',') END, true);
END $$;
CREATE FUNCTION enter(is_sys text, u text, m text, c text, b text) RETURNS void LANGUAGE plpgsql SET search_path = liveskill AS $$
BEGIN
  PERFORM set_config('app.sys', is_sys, true), set_config('app.user', u, true), set_config('app.member', m, true), set_config('app.company', c, true), set_config('app.manager', b, true),
          set_config('app.below', '', true), set_config('app.above', '', true), set_config('app.owner', '', true);
  IF m <> '' THEN PERFORM look(); END IF;
END $$;

-- Where somebody hangs in the tree: inside their own company, never in a circle, and always under someone. Only an employer moves people, never themselves.
CREATE FUNCTION hang() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old_sys text := coalesce(current_setting('app.sys', true), ''); at uuid; n int := 0; bad text; moved boolean := TG_OP = 'INSERT' OR NEW.lead_id IS DISTINCT FROM OLD.lead_id;
BEGIN
  IF old_sys <> 'on' THEN
    IF TG_OP = 'UPDATE' AND ((moved AND (NOT boss() OR NEW.id = mem())) OR (NEW.manager AND NOT OLD.manager AND NOT top()) OR NEW.owner <> OLD.owner OR NEW.company_id <> OLD.company_id) THEN bad := 'LS004'; END IF;
    IF TG_OP = 'INSERT' AND (NEW.owner OR (NEW.manager AND NOT top())) THEN bad := 'LS004'; END IF;
    IF bad IS NOT NULL THEN RAISE EXCEPTION 'only the employer changes this' USING ERRCODE = bad; END IF;
  END IF;
  PERFORM set_config('app.sys', 'on', true);
  IF NEW.owner THEN NEW.lead_id := NULL;
  ELSE
    IF NEW.lead_id IS NOT NULL AND NEW.left_at IS NULL AND EXISTS (SELECT 1 FROM members WHERE id = NEW.lead_id AND left_at IS NOT NULL) THEN NEW.lead_id := NULL; END IF;
    IF NEW.lead_id IS NULL THEN SELECT id INTO NEW.lead_id FROM members WHERE company_id = NEW.company_id AND owner AND id <> NEW.id LIMIT 1;
    ELSIF moved THEN
      IF NOT EXISTS (SELECT 1 FROM members WHERE id = NEW.lead_id AND company_id = NEW.company_id) THEN bad := 'LS003'; END IF;
      at := NEW.lead_id;
      WHILE at IS NOT NULL AND n < 400 LOOP IF at = NEW.id THEN bad := 'LS005'; EXIT; END IF; SELECT lead_id INTO at FROM members WHERE id = at; n := n + 1; END LOOP;
    END IF;
  END IF;
  PERFORM set_config('app.sys', old_sys, true);
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'cannot hang there' USING ERRCODE = bad; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER hang BEFORE INSERT OR UPDATE OF lead_id, manager, owner, left_at, company_id ON members FOR EACH ROW EXECUTE FUNCTION hang();

-- When somebody leaves, the people below them move to whoever was above
CREATE FUNCTION hand_over() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old_sys text := coalesce(current_setting('app.sys', true), '');
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  UPDATE members SET lead_id = NEW.lead_id WHERE lead_id = NEW.id;
  PERFORM set_config('app.sys', old_sys, true);
  RETURN NULL;
END $$;
CREATE TRIGGER hand_over AFTER UPDATE OF left_at ON members FOR EACH ROW WHEN (NEW.left_at IS NOT NULL AND OLD.left_at IS NULL) EXECUTE FUNCTION hand_over();
CREATE FUNCTION look_again() RETURNS trigger LANGUAGE plpgsql SET search_path = liveskill AS $$ BEGIN IF mem() IS NOT NULL THEN PERFORM look(); END IF; RETURN NULL; END $$;
CREATE TRIGGER look_again AFTER INSERT OR UPDATE OF lead_id, manager ON members FOR EACH STATEMENT EXECUTE FUNCTION look_again();

-- ---------- who may read and write which rows, now by the tree ----------
DROP POLICY see ON members; DROP POLICY boss_edits ON members;
CREATE POLICY see         ON members FOR SELECT USING (company_id = co() AND (id = mem() OR id = ANY ((SELECT below())::uuid[]) OR id = ANY ((SELECT above())::uuid[]) OR top() OR (boss() AND NOT owner AND NOT manager)));
CREATE POLICY boss_edits  ON members FOR UPDATE USING (company_id = co() AND (id = mem() OR (boss() AND id = ANY ((SELECT below())::uuid[])))) WITH CHECK (company_id = co() AND (boss() OR NOT (manager OR owner)));

DROP POLICY see ON levels; DROP POLICY boss_writes ON levels;
CREATE POLICY see         ON levels FOR SELECT USING (company_id = co() AND (member_id = mem() OR member_id = ANY ((SELECT below())::uuid[])));
CREATE POLICY from_above  ON levels USING (company_id = co() AND (member_id = ANY ((SELECT below())::uuid[]) OR (boss() AND member_id = mem()))) WITH CHECK (company_id = co() AND (member_id = ANY ((SELECT below())::uuid[]) OR (boss() AND member_id = mem())));

DROP POLICY see ON proofs;
CREATE POLICY see         ON proofs FOR SELECT USING (company_id = co() AND (
    member_id = mem() OR by_id = mem() OR (state IN ('ok', 'void') AND member_id = ANY ((SELECT below())::uuid[]))
    OR (state = 'wait' AND (ask_id = mem() OR (ask_id IS NULL AND EXISTS (
         SELECT 1 FROM levels l WHERE l.member_id = mem() AND l.skill_id = proofs.skill_id AND l.level >= proofs.level))))));

DROP POLICY see ON goals;
CREATE POLICY see         ON goals FOR SELECT USING (company_id = co() AND (member_id = mem() OR member_id = ANY ((SELECT below())::uuid[])));
DROP POLICY own_or_boss ON certs;
CREATE POLICY own_or_above ON certs USING (company_id = co() AND (member_id = mem() OR member_id = ANY ((SELECT below())::uuid[]))) WITH CHECK (company_id = co() AND (member_id = mem() OR member_id = ANY ((SELECT below())::uuid[])));

-- Who can confirm what: only yourself and those above and below you, by name. For the rest of the company, just how many.
CREATE OR REPLACE FUNCTION can_confirm() RETURNS TABLE (skill_id uuid, member_id uuid, level smallint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
#variable_conflict use_column
DECLARE old_sys text := coalesce(current_setting('app.sys', true), '');
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  RETURN QUERY SELECT l.skill_id, l.member_id, l.level FROM levels l JOIN members m ON m.id = l.member_id
    WHERE l.company_id = co() AND m.left_at IS NULL AND l.level >= 1 AND (m.id = mem() OR m.id = ANY ((SELECT below())::uuid[]) OR m.id = ANY ((SELECT above())::uuid[]));
  PERFORM set_config('app.sys', old_sys, true);
END $$;
CREATE FUNCTION cover() RETURNS TABLE (skill_id uuid, n1 int, n2 int, n3 int)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
#variable_conflict use_column
DECLARE old_sys text := coalesce(current_setting('app.sys', true), '');
BEGIN
  PERFORM set_config('app.sys', 'on', true);
  RETURN QUERY SELECT l.skill_id, count(*)::int, (count(*) FILTER (WHERE l.level >= 2))::int, (count(*) FILTER (WHERE l.level >= 3))::int FROM levels l JOIN members m ON m.id = l.member_id
    WHERE l.company_id = co() AND m.left_at IS NULL AND l.level >= 1 GROUP BY l.skill_id;
  PERFORM set_config('app.sys', old_sys, true);
END $$;
