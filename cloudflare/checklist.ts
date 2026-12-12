/// <reference types="@cloudflare/workers-types" />
// The studio's own checklist in the Studio Manager (owner, 2026-12-12):
//   "after confirm payment put draft then orders numbers. then if not finish by that day, it will bring to tomorrow
//    until i tick it. after finish draft then finalize: draft, finalize, delivers gdrive links to customers, and
//    lastly i can add task or checklist for myself".
//
// * Confirming an order's payment adds "Draft" for that order, for that day (addOrderTask in setPayment).
// * Ticking Draft adds "Finalize" (for the day it was ticked); ticking Finalize adds "Deliver Google Drive link".
// * Anything not ticked stays on the list every day after its day ("carried over"), until it is ticked.
// * The owner can add her own tasks (any day), tick, untick and delete them.
// * Auto tasks of a cancelled order drop off the list. Nothing is sent to customers from here.
import { todayInMalaysia } from '../src/order/shared';
import { HttpError, addEvent, json, logActivity, nowIso, readJson, type Env } from './lib';

type Row = Record<string, any>;
export type TaskKind = 'draft' | 'finalize' | 'deliver' | 'own';
const STEPS: TaskKind[] = ['draft', 'finalize', 'deliver'];
export const STEP_TITLE: Record<Exclude<TaskKind, 'own'>, string> = {
  draft: 'Draft',
  finalize: 'Finalize',
  deliver: 'Deliver Google Drive link to customer',
};
const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));

/**
 * Adds an order's checklist step (once: an order has at most one task of each step). Returns true if it was added.
 * Used when a payment is confirmed (draft) and when a step is ticked (the next one).
 */
export async function addOrderTask(env: Env, ref: string, kind: Exclude<TaskKind, 'own'>, due = todayInMalaysia()) {
  const r = await env.DB.prepare(`INSERT OR IGNORE INTO tasks (kind, ref, title, note, due, created_at) VALUES (?, ?, ?, '', ?, ?)`)
    .bind(kind, ref, STEP_TITLE[kind], due, nowIso()).run();
  return (r.meta?.changes ?? 0) > 0;
}

/**
 * Once, when the checklist first runs: orders already paid and in progress get the step they are at, for today,
 * so the list starts complete (not only with orders confirmed from now on).
 */
async function seed(env: Env) {
  const done = await env.DB.prepare(`SELECT value FROM meta WHERE key = 'checklist_seeded'`).first<Row>();
  if (done) return;
  const today = todayInMalaysia(), now = nowIso();
  const rows = await env.DB.prepare(`SELECT ref, progress, delivery FROM orders WHERE state = 'submitted' AND payment_status = 'Payment Confirmed'
      AND progress IN ('Payment Confirmed', 'In Design', 'Revision', 'Draft Sent', 'Awaiting Customer Approval', 'Completed')`).all<Row>();
  const stmts = rows.results.flatMap((o) => {
    const delivered = JSON.parse(o.delivery || '{}').status === 'Delivered';
    if (delivered) return [];
    const kind: TaskKind = ['Payment Confirmed', 'In Design'].includes(o.progress) ? 'draft' : o.progress === 'Completed' ? 'deliver' : 'finalize';
    return [env.DB.prepare(`INSERT OR IGNORE INTO tasks (kind, ref, title, note, due, created_at) VALUES (?, ?, ?, '', ?, ?)`).bind(kind, o.ref, STEP_TITLE[kind as 'draft'], today, now)];
  });
  stmts.push(env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('checklist_seeded', ?)`).bind(now));
  await env.DB.batch(stmts);
}

const COLS = `t.id, t.kind, t.ref, t.title, t.note, t.due, t.done_at, t.done_on, t.created_at,
  o.name AS order_name, o.design_code, o.design_name, o.threads, o.progress, o.delivery, o.deadline, o.need_by, o.type AS order_type`;

const shape = (t: Row) => {
  const links = JSON.parse(t.delivery || '{}').links ?? {};
  return {
    id: t.id, kind: t.kind as TaskKind, ref: t.ref, title: t.title, note: t.note, due: t.due, doneAt: t.done_at, doneOn: t.done_on,
    order: t.ref ? {
      name: t.order_name ?? '', design: t.design_code ? `${t.design_code} ${t.design_name ?? ''}`.trim() : t.order_type === 'custom' ? 'Custom design' : '',
      threads: t.threads ?? '', progress: t.progress ?? '', deadline: t.deadline || t.need_by || '', drive: links.drive || '',
    } : null,
  };
};

/** Open tasks for today and earlier (carried over), plus how many there are. Used by the dashboard and the morning note. */
export async function openTaskCount(env: Env) {
  const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM tasks t LEFT JOIN orders o ON o.ref = t.ref
      WHERE t.done_at IS NULL AND t.due <= ? AND (t.ref IS NULL OR o.progress IS NULL OR o.progress != 'Cancelled')`).bind(todayInMalaysia()).first<Row>();
  return Number(r?.n ?? 0);
}

/**
 * GET /api/admin/checklist — today (open tasks due today or carried over from earlier days, oldest first),
 * done today, coming up (own tasks planned for later days) and the last 30 days of finished tasks.
 */
export async function listTasks(env: Env) {
  await seed(env);
  const today = todayInMalaysia();
  const notCancelled = `(t.ref IS NULL OR o.progress IS NULL OR o.progress != 'Cancelled')`;
  const [open, later, done] = await Promise.all([
    env.DB.prepare(`SELECT ${COLS} FROM tasks t LEFT JOIN orders o ON o.ref = t.ref WHERE t.done_at IS NULL AND t.due <= ? AND ${notCancelled}
        ORDER BY t.due, CASE t.kind WHEN 'deliver' THEN 0 WHEN 'finalize' THEN 1 WHEN 'draft' THEN 2 ELSE 3 END, t.id LIMIT 500`).bind(today).all<Row>(),
    env.DB.prepare(`SELECT ${COLS} FROM tasks t LEFT JOIN orders o ON o.ref = t.ref WHERE t.done_at IS NULL AND t.due > ? AND ${notCancelled} ORDER BY t.due, t.id LIMIT 200`).bind(today).all<Row>(),
    env.DB.prepare(`SELECT ${COLS} FROM tasks t LEFT JOIN orders o ON o.ref = t.ref WHERE t.done_at IS NOT NULL AND t.done_on >= date(?, '-30 days') ORDER BY t.done_at DESC LIMIT 300`).bind(today).all<Row>(),
  ]);
  return json({ today, open: open.results.map(shape), later: later.results.map(shape), done: done.results.map(shape) });
}

/** POST /api/admin/checklist { title, due?, note? } — a task of the studio's own. */
export async function addTask(req: Request, env: Env) {
  const body = await readJson(req);
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : '';
  if (title.length < 2) throw new HttpError(400, 'Write what you need to do.');
  const due = isDay(body.due) ? body.due : todayInMalaysia();
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : '';
  await env.DB.prepare(`INSERT INTO tasks (kind, ref, title, note, due, created_at) VALUES ('own', NULL, ?, ?, ?, ?)`).bind(title, note, due, nowIso()).run();
  return listTasks(env);
}

/**
 * POST /api/admin/checklist/:id { action: 'done' | 'undo' | 'delete' | 'move', due? }
 * done: ticks it and, for an order step, adds the next step for today. undo: unticks it (and takes back the next
 * step if that one isn't ticked yet). delete: own tasks only. move: own tasks only, to another day.
 */
export async function taskAction(req: Request, env: Env, id: string) {
  const body = await readJson(req);
  const t = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(Number(id)).first<Row>();
  if (!t) throw new HttpError(404, 'This task no longer exists. Tap Refresh.');
  const today = todayInMalaysia(), now = nowIso();
  const step = STEPS.indexOf(t.kind), next = step >= 0 ? STEPS[step + 1] : undefined;
  switch (body.action) {
    case 'done': {
      if (t.done_at) break;
      await env.DB.prepare('UPDATE tasks SET done_at = ?, done_on = ? WHERE id = ?').bind(now, today, t.id).run();
      if (t.ref) {
        await addEvent(env, t.ref, 'admin', 'checklist', `Checklist: ${t.title} ✓`);
        if (next) await addOrderTask(env, t.ref, next as Exclude<TaskKind, 'own'>, today);
      }
      await logActivity(env, 'checklist', `Ticked: ${t.title}${t.ref ? ' · ' + t.ref : ''}`, t.ref);
      break;
    }
    case 'undo': {
      if (!t.done_at) break;
      await env.DB.prepare('UPDATE tasks SET done_at = NULL, done_on = NULL WHERE id = ?').bind(t.id).run();
      // Ticked by mistake: the next step goes away again, unless it was ticked too.
      if (t.ref && next) await env.DB.prepare('DELETE FROM tasks WHERE ref = ? AND kind = ? AND done_at IS NULL').bind(t.ref, next).run();
      if (t.ref) await addEvent(env, t.ref, 'admin', 'checklist', `Checklist: ${t.title} unticked`);
      await logActivity(env, 'checklist', `Unticked: ${t.title}${t.ref ? ' · ' + t.ref : ''}`, t.ref);
      break;
    }
    case 'delete':
      if (t.kind !== 'own') throw new HttpError(409, 'Order steps can’t be deleted. Tick them when they’re done.');
      await env.DB.prepare('DELETE FROM tasks WHERE id = ?').bind(t.id).run();
      break;
    case 'move':
      if (t.kind !== 'own') throw new HttpError(409, 'Order steps stay on the list until you tick them.');
      if (!isDay(body.due)) throw new HttpError(400, 'Choose a day.');
      await env.DB.prepare('UPDATE tasks SET due = ? WHERE id = ?').bind(body.due, t.id).run();
      break;
    default: throw new HttpError(400, 'Unknown action.');
  }
  return listTasks(env);
}
