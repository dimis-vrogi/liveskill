-- Anyone can create an account. A new company looks around at once, and adds its people after whoever runs LiveSkill has activated it.
ALTER TABLE companies ADD COLUMN active_at timestamptz;
SELECT set_config('app.sys', 'on', true);
UPDATE companies SET active_at = created_at;
-- "Continue with Google": Google's own number for the person, which never changes. The email can.
ALTER TABLE users ADD COLUMN google_id text UNIQUE;
ALTER TABLE versions ENABLE ROW LEVEL SECURITY;
