/// <reference types="@cloudflare/workers-types" />
// The studio's workflow stage per order (standard catalogue orders and custom orders have separate tracks; see
// STANDARD_STAGES / CUSTOM_STAGES in src/order/shared.ts). The stage is worked out from what really happened on the
// order, so every route that changes an order calls syncStage afterwards: when the stage changes it is stored and a
// 'stage' event (with its time) goes into the order's history. Customers never see it.
import { currentStage, deriveStage, stagesFor } from '../src/order/shared';
import { HttpError, addEvent, logActivity, nowIso, readJson, type Env } from './lib';

type Row = Record<string, any>;

/** Draft and final file counts per order (one query for many orders). */
export async function fileCounts(env: Env, refs?: string[]) {
  const rows = refs && refs.length === 1
    ? await env.DB.prepare(`SELECT ref, kind, COUNT(*) AS n FROM files WHERE ref = ? AND kind IN ('draft', 'final', 'gen_draft', 'gen_final') GROUP BY ref, kind`).bind(refs[0]).all<Row>()
    : await env.DB.prepare(`SELECT ref, kind, COUNT(*) AS n FROM files WHERE ref IS NOT NULL AND kind IN ('draft', 'final', 'gen_draft', 'gen_final') GROUP BY ref, kind`).all<Row>();
  const m = new Map<string, { drafts: number; finals: number; generating?: boolean }>();
  for (const r of rows.results) {
    const c = m.get(r.ref) ?? { drafts: 0, finals: 0 };
    // Generated drafts/finals waiting for the studio's review count too (see cloudflare/production.ts).
    if (r.kind === 'draft' || r.kind === 'gen_draft') c.drafts += r.n; else c.finals += r.n;
    m.set(r.ref, c);
  }
  // Drafts being made from a production template (render_jobs, schema v6).
  const jobs = refs && refs.length === 1
    ? await env.DB.prepare(`SELECT ref FROM render_jobs WHERE ref = ? AND mode = 'draft' AND status IN ('queued', 'generating')`).bind(refs[0]).all<Row>()
    : await env.DB.prepare(`SELECT ref FROM render_jobs WHERE mode = 'draft' AND status IN ('queued', 'generating')`).all<Row>();
  for (const r of jobs.results) m.set(r.ref, { ...(m.get(r.ref) ?? { drafts: 0, finals: 0 }), generating: true });
  return m;
}

const parse = (s: unknown, fallback: unknown) => { try { return typeof s === 'string' ? JSON.parse(s) : s ?? fallback; } catch { return fallback; } };

/** The derived stage of an order row (as stored in D1) and the stage shown to the studio. */
export function stageOf(o: Row, files: { drafts: number; finals: number; generating?: boolean } | undefined) {
  const derived = deriveStage({
    type: o.type, progress: o.progress, payment_status: o.payment_status, approval_status: o.approval_status, final_approved_at: o.final_approved_at,
    revisions_used: o.revisions_used, delivery: parse(o.delivery, {}), drafts: files?.drafts ?? 0, finals: files?.finals ?? 0, generating: !!files?.generating,
  });
  return { derived, stage: currentStage(derived, o.stage_manual, o.stage_manual_base) };
}

/**
 * Brings the stored stage in line with the order. A hand-set stage is dropped as soon as the order really changes
 * (its derived stage moves on). Returns the stage.
 */
export async function syncStage(env: Env, ref: string, actor: 'admin' | 'customer' | 'system' = 'system') {
  const o = await env.DB.prepare(`SELECT ref, type, progress, payment_status, approval_status, final_approved_at, revisions_used, delivery, stage, stage_manual, stage_manual_base
    FROM orders WHERE ref = ? AND state = 'submitted'`).bind(ref).first<Row>();
  if (!o) return null;
  const { derived, stage } = stageOf(o, (await fileCounts(env, [ref])).get(ref));
  const staleManual = !!o.stage_manual && o.stage_manual_base !== derived;
  if (stage !== o.stage || staleManual) {
    await env.DB.prepare(`UPDATE orders SET stage = ?${staleManual ? ', stage_manual = NULL, stage_manual_base = NULL' : ''} WHERE ref = ?`).bind(stage, ref).run();
    // The first time an older order is seen, its stage is only recorded (its earlier steps have no times).
    if (stage !== o.stage) await addEvent(env, ref, actor, 'stage', o.stage ? `Workflow: ${o.stage} → ${stage}` : `Workflow stage recorded: ${stage}`, stage);
  }
  return stage;
}

/**
 * POST /api/admin/orders/:ref/stage { stage, note } — the studio sets the workflow stage by hand (e.g. "Awaiting
 * Customer Information" on a custom order). It holds until the next real change on the order. `stage: ''` goes back
 * to the automatic stage. Nothing is sent to the customer and the customer-facing status is not changed.
 */
export async function setStage(req: Request, env: Env, ref: string) {
  const o = await env.DB.prepare(`SELECT * FROM orders WHERE ref = ? AND state = 'submitted'`).bind(ref).first<Row>();
  if (!o) throw new HttpError(404, 'Order not found.');
  const body = await readJson(req);
  const wanted = typeof body.stage === 'string' ? body.stage : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
  if (wanted && !stagesFor(o.type).includes(wanted)) throw new HttpError(400, 'That stage doesn’t belong to this kind of order.');
  if (o.progress === 'Cancelled' && wanted) throw new HttpError(409, 'This order is cancelled.');
  if (wanted === 'Generating Draft') throw new HttpError(400, 'This stage is only set while a draft is being generated.');
  const { derived } = stageOf(o, (await fileCounts(env, [ref])).get(ref));
  const before = o.stage ?? derived;
  const after = wanted || derived;
  await env.DB.prepare('UPDATE orders SET stage = ?, stage_manual = ?, stage_manual_base = ?, updated_at = ? WHERE ref = ?')
    .bind(after, wanted && wanted !== derived ? wanted : null, wanted && wanted !== derived ? derived : null, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'stage', `Workflow set by hand: ${before} → ${after}${wanted ? '' : ' (automatic)'}${note ? ' · ' + note : ''}`, after);
  await logActivity(env, 'orders', `${ref}: workflow ${before} → ${after}`, ref);
}

