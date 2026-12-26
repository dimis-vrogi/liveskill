/* The database. Two ways to run:
     - DATABASE_URL is set: a normal Postgres (Render, Supabase or any other).
     - DATABASE_URL is empty: a small Postgres that lives in the "data" folder, to try the website on your own computer.

   Everything happens inside db.tx(who, work). The first thing a transaction does is tell the database who is asking,
   and the database itself refuses rows that this person may not see (see migrations/001-start.sql). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATE = 1082, INT8 = 20;

async function connect(url, dataDir) {
  if (url) {
    const { default: pg } = await import('pg');
    pg.types.setTypeParser(DATE, v => v);              // a date stays '2027-06-30'
    pg.types.setTypeParser(INT8, Number);
    const local = /@(localhost|127\.0\.0\.1|\[::1\])[:/]|host=\//.test(url) || !/\./.test(new URL(url).hostname);
    const pool = new pg.Pool({ connectionString: url.replace(/[?&]sslmode=[^&]*/, ''), max: 6, idleTimeoutMillis: 10000, connectionTimeoutMillis: 15000, ssl: local ? false : { rejectUnauthorized: false } });
    pool.on('error', e => console.log('database connection dropped:', e.message));
    return {
      name: 'postgres',
      async use(work) {
        const c = await pool.connect(); let bad;
        try { return await work((text, values) => c.query(text, values)); } catch (e) { bad = e; throw e; } finally { c.release(bad?.fatal); }
      },
      end: () => pool.end(),
    };
  }
  let PGlite;
  try { ({ PGlite } = await import('@electric-sql/pglite')); }
  catch { throw new Error('Set DATABASE_URL, or run "npm install" again so the small built-in database is added.'); }
  if (dataDir !== 'memory://') fs.mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create(dataDir === 'memory://' ? dataDir : path.join(dataDir, 'db'), { parsers: { [DATE]: v => v, [INT8]: Number } });
  let queue = Promise.resolve();                        // one connection, so one transaction at a time
  return {
    name: 'built-in',
    use(work) {
      const turn = queue.then(() => work((text, values) => values ? lite.query(text, values) : lite.exec(text).then(r => r.at(-1) || { rows: [] })));
      queue = turn.catch(() => {}); return turn;
    },
    end: () => lite.close(),
  };
}

export async function openDb(url, dataDir) {
  const link = await connect(url, dataDir);
  let role = '';

  const wrap = run => {
    const q = async (text, values = []) => (await run(text, values)).rows;
    q.one = async (text, values) => (await q(text, values))[0];
    q.val = async (text, values) => { const r = await q.one(text, values); return r && Object.values(r)[0]; };
    q.count = async (text, values = []) => { const r = await run(text, values); return r.rowCount ?? r.affectedRows ?? 0; };
    /* run a few statements with system rights inside the same transaction */
    q.sys = async work => {
      const old = await q.val(`SELECT coalesce(current_setting('app.sys', true), '')`);
      await q(`SELECT set_config('app.sys', 'on', true)`);
      const out = await work(q);
      await q(`SELECT set_config('app.sys', $1, true)`, [old]);
      return out;
    };
    return q;
  };

  const tx = (who, work) => link.use(async run => {
    await run('BEGIN; SET LOCAL search_path TO liveskill, public;' + role);
    try {
      await run(`SELECT set_config('app.sys', $1, true), set_config('app.user', $2, true), set_config('app.member', $3, true), set_config('app.company', $4, true), set_config('app.manager', $5, true)`,
        [who === 'system' ? 'on' : '', who.user || '', who.member || '', who.company || '', who.manager ? 'on' : '']);
      const out = await work(wrap(run));
      await run('COMMIT');
      return out;
    } catch (e) { try { await run('ROLLBACK'); } catch { e.fatal = true; } throw e; }
  });

  /* ---- bring the database up to date ---- */
  await link.use(async run => {
    await run('CREATE SCHEMA IF NOT EXISTS liveskill');
    await run('CREATE TABLE IF NOT EXISTS liveskill.versions (file text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())');
    const done = new Set((await run('SELECT file FROM liveskill.versions', [])).rows.map(r => r.file));
    for (const file of fs.readdirSync(path.join(here, 'migrations')).filter(f => f.endsWith('.sql')).sort()) {
      if (done.has(file)) continue;
      await run('BEGIN; SET LOCAL search_path TO liveskill, public;');
      try {
        await run(fs.readFileSync(path.join(here, 'migrations', file), 'utf8'));
        await run('INSERT INTO liveskill.versions (file) VALUES ($1)', [file]);
        await run('COMMIT'); console.log('database: applied', file);
      } catch (e) { await run('ROLLBACK'); throw new Error(`database update ${file} failed: ${e.message}`); }
    }
    /* Some hosts connect as a user who skips row rules (Supabase's postgres, a local superuser). Then every transaction steps down to a plain role. */
    const me = (await run('SELECT rolsuper OR rolbypassrls AS strong FROM pg_roles WHERE rolname = current_user', [])).rows[0];
    if (me?.strong) {
      await run(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'liveskill_app') THEN CREATE ROLE liveskill_app NOLOGIN; END IF; END $$`);
      await run(`GRANT liveskill_app TO CURRENT_USER; GRANT USAGE ON SCHEMA liveskill TO liveskill_app;
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA liveskill TO liveskill_app; GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA liveskill TO liveskill_app; GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA liveskill TO liveskill_app`);
      role = ' SET LOCAL ROLE liveskill_app;';
    }
  });

  return { name: link.name, stepsDown: !!role, tx, system: work => tx('system', work), end: link.end };
}
