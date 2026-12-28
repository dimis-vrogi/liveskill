-- A proof may be confirmed by someone outside the company, through a link that its sender gives them, when nobody inside has the level.

ALTER TABLE proofs ADD COLUMN outside boolean NOT NULL DEFAULT false;       -- by_name and by_title are then what that person wrote about themselves
ALTER TABLE tokens DROP CONSTRAINT tokens_kind_check;
ALTER TABLE tokens ADD CONSTRAINT tokens_kind_check CHECK (kind IN ('verify', 'reset', 'invite', 'link', 'slack', 'vouch'));

-- The rule of LiveSkill: someone else confirms, and already had at least that level. For an outsider the server checks the link, so only the server itself may write one.
CREATE OR REPLACE FUNCTION proof_rule() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = liveskill AS $$
DECLARE old_sys text := coalesce(current_setting('app.sys', true), ''); fine boolean;
BEGIN
  IF NEW.outside AND (TG_OP = 'INSERT' OR NOT OLD.outside) AND old_sys <> 'on' THEN
    RAISE EXCEPTION 'someone else must confirm' USING ERRCODE = 'LS001'; END IF;
  IF NEW.state IN ('ok', 'back') AND (TG_OP = 'INSERT' OR OLD.state <> NEW.state) THEN
    IF NEW.outside THEN
      IF NEW.by_id IS NOT NULL OR NEW.by_name = '' OR old_sys <> 'on' THEN RAISE EXCEPTION 'someone else must confirm' USING ERRCODE = 'LS001'; END IF;
      RETURN NEW;
    END IF;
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
