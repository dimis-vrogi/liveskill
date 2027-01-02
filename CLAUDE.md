# LiveSkill

Employees send proof from their work, a colleague who already has the level confirms it, and the company sees who can do what, where the gaps are and which certificates expire. Live at https://liveskill-uneh.onrender.com.

`README.md` explains every part in plain words. Read the section about the part you are changing, and update it when the part changes.

## Commands

- `npm install`, then `npm start`: http://localhost:3000, with a small built-in database in `data/`. It needs no settings. Node 20 or newer.
- `npm test`: starts the real site with an empty database and stand-ins for every outside service. Takes about a minute and a half.
- One file: `node --test test/8-suggest.test.js`. A new test file also has to be added to `test` in `package.json`.

## Where things are

- `server.js` starts everything. `src/` is the server, one file per subject.
- `public/js/` holds the pages, as plain JavaScript modules without a framework or build step: `me.js` for employees, `co.js` for companies, `dash.js` for the two dashboards.
- `public/js/content.js`, `sectors.js` and `levelnames.js`: the ready sectors, skills, tasks and level names
- `src/migrations/`: the database. Each file runs once, in order, at the next start.

## Always

- Who sees what is decided by row rules in the database (`src/migrations/007-hierarchy.sql`), not only by the code. A new table gets its rules in the same migration, and a test that tries to break them.
- Managers never see the coach, streaks, suggestions, someone's own plan, or a proof that wasn't confirmed.
- Nobody confirms their own proof, or a level they don't have.
- Never edit a migration that has run. Add the next number.
- Values go into SQL as parameters (`$1`).
- The site works fully without AI. Names are taken out before anything is sent (`src/hide.js`), every answer is checked, and the page says when AI wrote something.
- Every text in Greek and English, and every page on a phone as well as a computer.
- Keep the connections to Slack, Teams, GitHub and Jira. `pg` is the only package the live site needs; ask before adding one.

## Going live

A push to `main` goes live on Render by itself, and new migrations run at the start. There are no automatic copies of the database, so say it first if a change could lose data.

1. `npm test` passes.
2. Push, then check that https://liveskill-uneh.onrender.com/health answers. On the free plan the first visit can take a minute.

For a change to documents only, put `[skip render]` in the commit message, so the site doesn't restart.
