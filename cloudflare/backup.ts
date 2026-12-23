/// <reference types="@cloudflare/workers-types" />
// Full backup (expansion Phase 2, step 0): every table of the database in one JSON file, downloaded by the studio
// before a big change (and whenever they like). The monthly CSV backups only cover orders and money; this one has
// the catalogue, prices, promotions, products, settings, history, checklist, reviews… too.
// Left out: sign-in sessions and rate limits (worthless after a restore), and two secrets kept in settings (the
// renderer's GitHub token and the notification signing key): their values are replaced by a note. Pictures, videos
// and receipts are files in KV storage, not in the database, so they are not in this file.
import { logActivity, nowIso, type Env } from './lib';

const SKIP_TABLES = new Set(['sessions', 'rate_limits']);
const SECRET_SETTINGS = new Set(['renderer', 'vapid']);

/** GET /api/admin/backup/full */
export async function fullBackup(env: Env) {
  const tables = (await env.DB.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\' ORDER BY name`)
    .all<{ name: string }>()).results.map((r) => r.name).filter((n) => !SKIP_TABLES.has(n) && /^[a-z_][a-z0-9_]*$/.test(n));
  const out: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  for (const t of tables) {
    // Read in pages so a big table never hits the result size limit.
    const rows: Record<string, unknown>[] = [];
    for (let offset = 0; ; offset += 1000) {
      const page = (await env.DB.prepare(`SELECT * FROM "${t}" LIMIT 1000 OFFSET ?`).bind(offset).all<Record<string, unknown>>()).results;
      rows.push(...page);
      if (page.length < 1000) break;
    }
    if (t === 'settings') for (const r of rows) if (SECRET_SETTINGS.has(String(r.key))) r.value = '"(secret, not included in backups: connect it again after a restore)"';
    out[t] = rows;
    counts[t] = rows.length;
  }
  const schema = (await env.DB.prepare(`SELECT value FROM meta WHERE key = 'schema'`).first<{ value: string }>())?.value ?? '';
  const at = nowIso();
  const body = JSON.stringify({ kind: 'paperless-full-backup', version: 1, schema, at, counts, tables: out });
  await logActivity(env, 'backups', `Full backup downloaded (${tables.length} tables, ${Object.values(counts).reduce((a, b) => a + b, 0)} rows)`);
  const day = new Date(Date.parse(at) + 8 * 3600_000).toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="paperless-full-backup-${day}.json"`,
      'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
    },
  });
}

