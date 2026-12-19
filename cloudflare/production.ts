/// <reference types="@cloudflare/workers-types" />
// Production from design templates (no AI, no paid service). For a standard catalogue order whose design has a
// production template (TEMPLATES in src/order/cardfill.ts, files in public/studio-tpl/<CODE>/):
//   1. The card text is filled from the order form by rules (fillCard) and saved as revision 1. Every edit in the
//      studio is a new revision; nothing is overwritten.
//   2. "Generate draft" queues a render job. The renderer (production/render.mjs, run by GitHub Actions or any
//      computer with Chrome + ffmpeg) fetches the job through a signed link, makes the PNG/MP4 with the DRAFT
//      watermark and uploads them here as files of kind gen_draft. Nothing is shown to the customer yet.
//   3. "Approve & send draft" publishes them (kind draft → Track Order) and records the draft as sent.
//   4. After the customer approves, "Generate final" makes the same card without the watermark (gen_final) and
//      "Approve final" turns them into the order's final files.
// Only one job per order runs at a time (unique index), so a double tap can't start two.
import { CardData, TEMPLATES, checkCard, cleanCard, fillCard } from '../src/order/cardfill';
import { PAYMENT } from '../src/order/shared';
import { HttpError, addEvent, cleanFileName, json, logActivity, nowIso, randomId, readJson, type Env } from './lib';
import { signLink, verifyLink } from './documents';
import { getOrder, markDraftSent } from './admin';
import { syncStage } from './workflow';
import { notifyStudio } from './push';

type Row = Record<string, any>;
const parse = <T>(s: unknown, fallback: T): T => { try { return typeof s === 'string' ? JSON.parse(s) : (s as T) ?? fallback; } catch { return fallback; } };

const JOB_MINUTES = 180;
const MAX_FILE = 25 * 1024 * 1024;
const MAX_MUSIC = 15 * 1024 * 1024;
type Product = 'card' | 'video';
const LABEL: Record<Product, string> = { card: 'Card Invitation', video: 'Video' };

/** File names the owner asked for: DRAFT_(Order Code)_Video / (Order Code)_Video_FINAL. */
export const outputName = (ref: string, product: Product, mode: 'draft' | 'final') =>
  `${mode === 'draft' ? `DRAFT_${ref}_${LABEL[product]}` : `${ref}_${LABEL[product]}_FINAL`}.${product === 'card' ? 'png' : 'mp4'}`;

const productsFor = (pkg: string, code: string): Product[] => {
  const want: Product[] = pkg === 'image' ? ['card'] : pkg === 'video' ? ['video'] : ['card', 'video'];
  return want.filter((p) => TEMPLATES[code]?.products.includes(p));
};

const templateOf = (o: Row) => (o.type === 'catalogue' && o.design_code && TEMPLATES[o.design_code] ? { code: o.design_code as string, ...TEMPLATES[o.design_code] } : null);

async function latestRevision(env: Env, ref: string) {
  return env.DB.prepare('SELECT rev, card, flags, note, by, created_at FROM card_revisions WHERE ref = ? ORDER BY rev DESC LIMIT 1').bind(ref).first<Row>();
}

async function addRevision(env: Env, ref: string, card: CardData, by: string, note: string, flags: unknown = null) {
  const last = await latestRevision(env, ref);
  const rev = (last?.rev ?? 0) + 1;
  await env.DB.prepare('INSERT INTO card_revisions (ref, rev, card, flags, note, by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(ref, rev, JSON.stringify(card), flags ? JSON.stringify(flags) : null, note.slice(0, 300), by, nowIso()).run();
  return rev;
}

const fillInput = (o: Row) => ({ ref: o.ref, design_code: o.design_code, pkg: o.package, input: { ev: parse<Record<string, string>>(o.event, {}) } });

/** Jobs that never reported back are marked failed after an hour, so the studio can try again. */
async function expireStuckJobs(env: Env, ref: string) {
  const cutoff = new Date(Date.now() - 60 * 60_000).toISOString();
  await env.DB.prepare(`UPDATE render_jobs SET status = 'failed', error = 'The renderer did not finish within an hour.', finished_at = ?
    WHERE ref = ? AND status = 'generating' AND started_at < ?`).bind(nowIso(), ref, cutoff).run();
}

async function rendererSettings(env: Env): Promise<{ repo: string; token: string } | null> {
  const row = await env.DB.prepare(`SELECT value FROM settings WHERE key = 'renderer'`).first<Row>();
  const v = parse<Row | null>(row?.value, null);
  return v?.repo && v?.token ? { repo: v.repo, token: v.token } : null;
}

async function jobLink(env: Env, origin: string, id: string) {
  const { exp, sig } = await signLink(env, `render|${id}`, JOB_MINUTES);
  return `${origin}/api/render/${id}/${exp}/${sig}`;
}

/* ---------------- studio (signed in) ---------------- */

/** GET /api/admin/orders/:ref/production — the order's card text, checks, revisions and renders. */
export async function production(env: Env, ref: string, origin: string) {
  const o = await getOrder(env, ref);
  const tpl = templateOf(o);
  if (!tpl) return json({ template: null, reason: o.type === 'custom' ? 'custom' : 'no-template' });
  await expireStuckJobs(env, ref);
  let last = await latestRevision(env, ref);
  if (!last) {
    const { card, flags } = fillCard(fillInput(o));
    await addRevision(env, ref, card, 'system', 'Filled from the order form', flags);
    await addEvent(env, ref, 'system', 'production', 'Card text filled from the order form (revision 1)');
    last = await latestRevision(env, ref);
  }
  const [revs, jobs, music, renderer] = await Promise.all([
    env.DB.prepare('SELECT rev, note, by, created_at FROM card_revisions WHERE ref = ? ORDER BY rev DESC LIMIT 50').bind(ref).all<Row>(),
    env.DB.prepare('SELECT id, rev, mode, products, status, error, files, published_at, created_at, started_at, finished_at FROM render_jobs WHERE ref = ? ORDER BY created_at DESC LIMIT 20').bind(ref).all<Row>(),
    env.DB.prepare(`SELECT id, name, size, created_at FROM files WHERE ref = ? AND kind = 'music' ORDER BY created_at DESC LIMIT 1`).bind(ref).first<Row>(),
    rendererSettings(env),
  ]);
  const card = cleanCard(parse<CardData>(last!.card, {} as CardData)); // older revisions get the newer fields, empty
  const firstFill = (await env.DB.prepare('SELECT flags FROM card_revisions WHERE ref = ? AND rev = 1').bind(ref).first<Row>())?.flags;
  const runningJob = jobs.results.find((j) => j.status === 'queued' || j.status === 'generating');
  return json({
    template: { ...tpl, products: productsFor(o.package, tpl.code) },
    rev: last!.rev, card, checks: checkCard(card, o.package, tpl.code), fillFlags: parse(firstFill, []),
    revisions: revs.results,
    jobs: await Promise.all(jobs.results.map(async (j) => ({
      ...j, products: String(j.products).split(','), files: parse(j.files, []),
      // The signed job link, for running the renderer by hand while a job waits.
      link: j === runningJob ? await jobLink(env, origin, j.id) : undefined,
    }))),
    music: music ?? null,
    renderer: { connected: !!renderer, repo: renderer?.repo ?? null },
    canDraft: o.payment_status === PAYMENT.confirmed && o.progress !== 'Cancelled',
    canFinal: !!o.final_approved_at && o.progress !== 'Cancelled',
  });
}

/** POST /api/admin/orders/:ref/production { action: save | refill | render | publish | cancel, … } */
export async function productionAction(req: Request, env: Env, ref: string, url: URL, ctx: ExecutionContext) {
  const o = await getOrder(env, ref);
  const tpl = templateOf(o);
  if (!tpl) throw new HttpError(409, 'This order has no production template (custom orders and designs without a template are made by hand).');
  const body = await readJson(req, 128 * 1024);
  const now = nowIso();
  switch (body.action) {
    case 'save': {
      const card = cleanCard(body.card);
      const last = await latestRevision(env, ref);
      if (last && last.card === JSON.stringify(card)) return production(env, ref, url.origin);
      const rev = await addRevision(env, ref, card, 'admin', typeof body.note === 'string' ? body.note.trim() : '');
      await addEvent(env, ref, 'admin', 'production', `Card text saved (revision ${rev})${body.note ? `: ${String(body.note).slice(0, 120)}` : ''}`);
      break;
    }
    case 'refill': {
      const { card, flags } = fillCard(fillInput(o));
      const rev = await addRevision(env, ref, card, 'admin', 'Filled again from the order form', flags);
      await addEvent(env, ref, 'admin', 'production', `Card text filled again from the order form (revision ${rev})`);
      break;
    }
    case 'render': {
      const mode = body.mode === 'final' ? 'final' : 'draft';
      if (o.progress === 'Cancelled') throw new HttpError(409, 'This order is cancelled.');
      if (o.payment_status !== PAYMENT.confirmed) throw new HttpError(409, 'Approve the payment first: drafts are only made for paid orders.');
      if (mode === 'final' && !o.final_approved_at) throw new HttpError(409, 'The customer hasn’t approved the draft yet. Record their approval first (Revisions → Customer approved).');
      const last = await latestRevision(env, ref);
      const card = cleanCard(parse<CardData>(last?.card, {} as CardData));
      const missing = checkCard(card, o.package, o.design_code).filter((f) => f.level === 'missing');
      if (mode === 'draft' && missing.length) throw new HttpError(400, `Fill in first: ${missing.map((f) => f.text).join(' ')}`);
      // The final uses exactly the card the customer approved: the latest draft that was sent.
      const sent = await env.DB.prepare(`SELECT rev FROM render_jobs WHERE ref = ? AND mode = 'draft' AND published_at IS NOT NULL ORDER BY published_at DESC LIMIT 1`).bind(ref).first<Row>();
      const rev = mode === 'final' && sent ? sent.rev : last!.rev;
      const products = productsFor(o.package, tpl.code);
      const id = randomId(12);
      try {
        await env.DB.prepare(`INSERT INTO render_jobs (id, ref, rev, mode, products, status, files, created_at) VALUES (?, ?, ?, ?, ?, 'queued', '[]', ?)`)
          .bind(id, ref, rev, mode, products.join(','), now).run();
      } catch (e) {
        if (/UNIQUE/i.test(String(e))) throw new HttpError(409, 'A draft or final is already being made for this order. Wait for it to finish, or cancel it.');
        throw e;
      }
      await addEvent(env, ref, 'admin', 'production', `${mode === 'draft' ? 'Draft' : 'Final'} queued from card revision ${rev} (${products.map((p) => LABEL[p]).join(' + ')})`);
      const r = await rendererSettings(env);
      if (r) ctx.waitUntil(dispatch(env, r, id, await jobLink(env, url.origin, id)));
      await syncStage(env, ref, 'admin');
      break;
    }
    case 'publish': {
      const job = await env.DB.prepare('SELECT * FROM render_jobs WHERE id = ? AND ref = ?').bind(String(body.job ?? ''), ref).first<Row>();
      if (!job || job.status !== 'done') throw new HttpError(409, 'This render isn’t finished.');
      if (job.published_at) throw new HttpError(409, 'Already approved.');
      if (o.progress === 'Cancelled') throw new HttpError(409, 'This order is cancelled.');
      const files = parse<{ product: Product; id: string }[]>(job.files, []);
      const kind = job.mode === 'final' ? 'final' : 'draft';
      const stmts = [env.DB.prepare('UPDATE render_jobs SET published_at = ? WHERE id = ?').bind(now, job.id)];
      for (const f of files) {
        stmts.push(env.DB.prepare(`INSERT INTO files (id, ref, kind, file_key, name, mime, size, created_at)
          SELECT ?, ref, ?, file_key, name, mime, size, ? FROM files WHERE id = ? AND ref = ?`).bind(randomId(18), kind, now, f.id, ref));
      }
      await env.DB.batch(stmts);
      if (kind === 'draft') {
        const msg = await markDraftSent(env, o, now);
        await addEvent(env, ref, 'admin', 'revision', `${msg} (generated draft, card revision ${job.rev})`);
        await logActivity(env, 'orders', `${ref}: ${msg}`, ref);
      } else {
        await addEvent(env, ref, 'admin', 'file', `Final files approved (card revision ${job.rev}): ${files.length} file${files.length === 1 ? '' : 's'}`);
        await logActivity(env, 'orders', `${ref}: final files approved`, ref);
      }
      break;
    }
    case 'cancel': {
      const r = await env.DB.prepare(`UPDATE render_jobs SET status = 'failed', error = 'Cancelled by the studio.', finished_at = ? WHERE id = ? AND ref = ? AND status IN ('queued', 'generating')`)
        .bind(now, String(body.job ?? ''), ref).run();
      if (!r.meta.changes) throw new HttpError(409, 'This render isn’t running.');
      await addEvent(env, ref, 'admin', 'production', 'Render cancelled');
      await syncStage(env, ref, 'admin');
      break;
    }
    default: throw new HttpError(400, 'Unknown action.');
  }
  return production(env, ref, url.origin);
}

/** Asks GitHub to run the renderer workflow (repository_dispatch). The job link is its only input. */
async function dispatch(env: Env, r: { repo: string; token: string }, id: string, link: string) {
  try {
    const res = await fetch(`https://api.github.com/repos/${r.repo}/dispatches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${r.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'paperless-studio-manager', 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_type: 'render-invitation', client_payload: { job: link } }),
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  } catch (e) {
    await env.DB.prepare(`UPDATE render_jobs SET status = 'failed', error = ?, finished_at = ? WHERE id = ? AND status = 'queued'`)
      .bind(`Could not start the renderer: ${String((e as Error).message ?? e).slice(0, 200)}`, nowIso(), id).run();
  }
}

/** POST /api/admin/orders/:ref/music — the song for the video (MP3, M4A or WAV, up to 15 MB). */
export async function uploadMusic(req: Request, env: Env, ref: string, url: URL) {
  await getOrder(env, ref);
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length) throw new HttpError(400, 'This file is empty.');
  if (buf.length > MAX_MUSIC) throw new HttpError(413, 'Music files can be up to 15 MB.');
  const mime = audioType(buf);
  if (!mime) throw new HttpError(415, 'Please upload an MP3, M4A or WAV music file.');
  const id = randomId(18), key = `orders/${ref}/${id}.${{ 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav' }[mime]}`;
  await env.FILES.put(key, buf);
  await env.DB.prepare('INSERT INTO files (id, ref, kind, file_key, name, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, ref, 'music', key, cleanFileName(req.headers.get('x-file-name'), mime), mime, buf.length, nowIso()).run();
  await addEvent(env, ref, 'admin', 'file', 'Music for the video uploaded');
  return production(env, ref, url.origin);
}

export function audioType(b: Uint8Array): string | null {
  const s = (a: number, n: number) => String.fromCharCode(...b.slice(a, a + n));
  if (b.length >= 3 && s(0, 3) === 'ID3') return 'audio/mpeg';
  if (b.length >= 2 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return 'audio/mpeg';
  if (b.length >= 12 && s(0, 4) === 'RIFF' && s(8, 4) === 'WAVE') return 'audio/wav';
  if (b.length >= 12 && s(4, 4) === 'ftyp') return 'audio/mp4';
  return null;
}

/** GET/POST /api/admin/renderer — where draft/final renders run (a GitHub repository + a token that may start it). */
export async function rendererInfo(env: Env) {
  const r = await rendererSettings(env);
  return json({ connected: !!r, repo: r?.repo ?? null });
}
export async function saveRenderer(req: Request, env: Env) {
  const body = await readJson(req);
  if (body.disconnect) {
    await env.DB.prepare(`DELETE FROM settings WHERE key = 'renderer'`).run();
    await logActivity(env, 'settings', 'Renderer disconnected');
    return rendererInfo(env);
  }
  const repo = String(body.repo ?? '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
  const token = String(body.token ?? '').trim();
  if (!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(repo)) throw new HttpError(400, 'Write the repository as owner/name.');
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,255}$/.test(token)) throw new HttpError(400, 'This doesn’t look like a GitHub token (it starts with github_pat_).');
  // Check the token can see the repository before saving it.
  const res = await fetch(`https://api.github.com/repos/${repo}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'paperless-studio-manager' } });
  if (!res.ok) throw new HttpError(400, `GitHub didn’t accept this token for ${repo} (answer ${res.status}).`);
  await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('renderer', ?, ?)`).bind(JSON.stringify({ repo, token }), nowIso()).run();
  await logActivity(env, 'settings', `Renderer connected: ${repo}`);
  return rendererInfo(env);
}

/* ---------------- renderer (signed link, no sign-in) ---------------- */

async function jobFromLink(env: Env, id: string, exp: string, sig: string) {
  await verifyLink(env, `render|${id}`, exp, sig, 'This render link has expired.');
  const job = await env.DB.prepare('SELECT * FROM render_jobs WHERE id = ?').bind(id).first<Row>();
  if (!job) throw new HttpError(404, 'Render job not found.');
  return job;
}

/**
 * /api/render/:id/:exp/:sig            GET  → the job (card text, products, file names, links)
 * /api/render/:id/:exp/:sig/music      GET  → the order's music (or 404: use the design's own)
 * /api/render/:id/:exp/:sig/file?product=card|video   PUT → one finished file
 * /api/render/:id/:exp/:sig/done       POST { ok, error? }
 */
export async function renderApi(req: Request, env: Env, url: URL, id: string, exp: string, sig: string, part: string | undefined, ctx: ExecutionContext) {
  const job = await jobFromLink(env, id, exp, sig);
  const base = `${url.origin}/api/render/${id}/${exp}/${sig}`;
  const open = job.status === 'queued' || job.status === 'generating';
  if (req.method === 'GET' && !part) {
    if (!open) throw new HttpError(409, `This job is ${job.status}.`);
    const o = await getOrder(env, job.ref);
    const rev = await env.DB.prepare('SELECT card FROM card_revisions WHERE ref = ? AND rev = ?').bind(job.ref, job.rev).first<Row>();
    const music = await env.DB.prepare(`SELECT id FROM files WHERE ref = ? AND kind = 'music' ORDER BY created_at DESC LIMIT 1`).bind(job.ref).first<Row>();
    if (job.status === 'queued') {
      await env.DB.prepare(`UPDATE render_jobs SET status = 'generating', started_at = ? WHERE id = ? AND status = 'queued'`).bind(nowIso(), id).run();
      await syncStage(env, job.ref, 'system');
    }
    const products = String(job.products).split(',') as Product[];
    return json({
      id, ref: job.ref, design: o.design_code, mode: job.mode, rev: job.rev, products, card: cleanCard(parse(rev?.card, {})),
      size: TEMPLATES[o.design_code] ? { card: TEMPLATES[o.design_code].card, video: TEMPLATES[o.design_code].video } : null,
      names: Object.fromEntries(products.map((p) => [p, outputName(job.ref, p, job.mode)])),
      music: music ? `${base}/music` : null, upload: `${base}/file`, done: `${base}/done`,
      watermark: job.mode === 'draft' ? 'DRAFT • paperlessstudio.co' : null,
    }, 200, { 'cache-control': 'no-store' });
  }
  if (req.method === 'GET' && part === 'music') {
    const f = await env.DB.prepare(`SELECT file_key, mime FROM files WHERE ref = ? AND kind = 'music' ORDER BY created_at DESC LIMIT 1`).bind(job.ref).first<Row>();
    const obj = f && await env.FILES.get(f.file_key, 'arrayBuffer');
    if (!obj) throw new HttpError(404, 'No music uploaded.');
    return new Response(obj, { headers: { 'content-type': f!.mime, 'cache-control': 'no-store' } });
  }
  if (req.method === 'PUT' && part === 'file') {
    if (!open) throw new HttpError(409, `This job is ${job.status}.`);
    const product = url.searchParams.get('product') as Product;
    if (!String(job.products).split(',').includes(product)) throw new HttpError(400, 'Unknown product.');
    const buf = new Uint8Array(await req.arrayBuffer());
    if (!buf.length || buf.length > MAX_FILE) throw new HttpError(413, 'The file must be between 1 byte and 25 MB.');
    const png = buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50, mp4 = buf.length > 12 && String.fromCharCode(...buf.slice(4, 8)) === 'ftyp';
    if (product === 'card' ? !png : !mp4) throw new HttpError(415, product === 'card' ? 'The card must be a PNG.' : 'The video must be an MP4.');
    const mime = product === 'card' ? 'image/png' : 'video/mp4';
    const fid = randomId(18), key = `orders/${job.ref}/${fid}.${product === 'card' ? 'png' : 'mp4'}`;
    await env.FILES.put(key, buf);
    const kind = job.mode === 'final' ? 'gen_final' : 'gen_draft';
    await env.DB.prepare('INSERT INTO files (id, ref, kind, file_key, name, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(fid, job.ref, kind, key, outputName(job.ref, product, job.mode), mime, buf.length, nowIso()).run();
    const files = parse<{ product: string; id: string }[]>(job.files, []).filter((f) => f.product !== product);
    files.push({ product, id: fid });
    await env.DB.prepare('UPDATE render_jobs SET files = ? WHERE id = ?').bind(JSON.stringify(files), id).run();
    return json({ ok: true, id: fid });
  }
  if (req.method === 'POST' && part === 'done') {
    if (!open) throw new HttpError(409, `This job is ${job.status}.`);
    const body = await readJson(req);
    const files = parse<{ product: string }[]>(job.files, []);
    const missing = String(job.products).split(',').filter((p) => !files.some((f) => f.product === p));
    const ok = body.ok === true && !missing.length;
    const error = ok ? null : (typeof body.error === 'string' && body.error.trim() ? body.error.trim().slice(0, 500) : `Missing: ${missing.join(', ')}`);
    await env.DB.prepare('UPDATE render_jobs SET status = ?, error = ?, finished_at = ? WHERE id = ?').bind(ok ? 'done' : 'failed', error, nowIso(), id).run();
    const what = job.mode === 'final' ? 'Final' : 'Draft';
    await addEvent(env, job.ref, 'system', 'production', ok ? `${what} generated (card revision ${job.rev}): waiting for your review` : `${what} could not be generated: ${error}`);
    await syncStage(env, job.ref, 'system');
    ctx.waitUntil(notifyStudio(env, ok
      ? { title: `${what} ready to review · ${job.ref}`, body: `Check it, then tap ${job.mode === 'final' ? 'Approve final' : 'Approve & send draft'}.`, url: `/admin?order=${job.ref}`, tag: job.ref }
      : { title: `${what} failed · ${job.ref}`, body: String(error).slice(0, 120), url: `/admin?order=${job.ref}`, tag: job.ref }).catch(() => undefined));
    return json({ ok });
  }
  throw new HttpError(404, 'Not found.');
}

/** Production templates (public/studio-tpl/) are only served to the signed-in studio, for the live preview. */
export const TEMPLATE_PREFIX = '/studio-tpl/';

/** GET /api/admin/studio-tpl/<CODE>/static|video, plates, fonts (the session cookie only reaches /api/admin). */
export async function serveTemplate(req: Request, env: Env, url: URL) {
  const u = new URL(url);
  u.pathname = url.pathname.slice('/api/admin'.length);
  u.search = '';
  const res = await env.ASSETS.fetch(new Request(u.toString(), { headers: req.headers }));
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'private, max-age=600');
  out.headers.set('x-robots-tag', 'noindex, nofollow');
  return out;
}
