-- What the levels 1, 2 and 3 are called on one skill, when the employer wrote their own: [["ελληνικά", "English"], null, ...]. null: the ready name.
ALTER TABLE skills ADD COLUMN levels jsonb;
