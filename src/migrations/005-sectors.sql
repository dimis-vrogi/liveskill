-- More kinds of company, a sector in the company's own words, skills that bring their own practice, and what the AI found on the web.

ALTER TABLE companies DROP CONSTRAINT companies_type_check;
ALTER TABLE companies ADD CONSTRAINT companies_type_check CHECK (type IN ('pm', 'con', 'soft', 'hosp', 'shop', 'fab', 'log', 'care', 'fin', 'edu', 'mkt', 'prop', 'other'));
ALTER TABLE companies ADD COLUMN sector text NOT NULL DEFAULT '';           -- in their own words. type is then the nearest of ours, or 'other'
ALTER TABLE companies ADD COLUMN certs jsonb NOT NULL DEFAULT '[]';         -- [["ελληνικά", "English"]]: certificates usual in that sector. Empty means those of the type

ALTER TABLE skills ADD COLUMN practice jsonb;                               -- [["ελληνικά", "English"], [...]]: what to do to reach level 1 and level 2

-- What the AI found about a sector or a skill, so that the same search is not paid for twice within a month. It says nothing about a person,
-- and who asked is not kept. Only the server itself reads it.
CREATE TABLE lookups (
  key        text PRIMARY KEY,
  data       jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE lookups ENABLE ROW LEVEL SECURITY;
ALTER TABLE lookups FORCE ROW LEVEL SECURITY;
CREATE POLICY system ON lookups USING (sys()) WITH CHECK (sys());
