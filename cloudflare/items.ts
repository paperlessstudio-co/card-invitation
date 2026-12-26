/// <reference types="@cloudflare/workers-types" />
// The products of an order (Phase 5 of the expansion): one row in `order_items` per product, saved with the order
// (cloudflare/orders.ts saveDraft). Each has its own production stage, a note for the studio and a delivery link,
// so a package or a cart of several products can be made and delivered one product at a time.
// Editable Canva templates: their template link and the product's after-purchase steps are PRIVATE (never in the
// public catalogue). The customer sees them on Track Order only once the studio has confirmed the payment and the
// order isn't cancelled. Nothing here messages the customer.
import { ITEM_STAGES, type CartRecord } from '../src/order/shared';
import { HttpError, addEvent, nowIso, readJson, type Env } from './lib';

type Row = Record<string, any>;
const parse = <T>(s: unknown, fallback: T): T => { try { return typeof s === 'string' && s ? JSON.parse(s) as T : fallback; } catch { return fallback; } };

/** The order's products for the Studio Manager (everything, in order). */
export async function orderItems(env: Env, ref: string) {
  const r = await env.DB.prepare('SELECT * FROM order_items WHERE ref = ? ORDER BY pos').bind(ref).all<Row>();
  return r.results.map((i) => ({ ...i, in_bundle: !!i.in_bundle }));
}

/** POST /api/admin/orders/:ref/items/:id { stage?, note?, link? } — one product's production stage, note and link. */
export async function setItem(req: Request, env: Env, ref: string, id: string) {
  const it = await env.DB.prepare('SELECT * FROM order_items WHERE id = ? AND ref = ?').bind(Number(id), ref).first<Row>();
  if (!it) throw new HttpError(404, 'This product isn’t part of the order.');
  const body = await readJson(req);
  const stage = body.stage === undefined ? it.stage : String(body.stage);
  if (!(ITEM_STAGES as readonly string[]).includes(stage)) throw new HttpError(422, 'Choose a stage.', { stage: 'Choose a stage.' });
  const note = body.note === undefined ? (it.note ?? '') : String(body.note ?? '').trim().slice(0, 1000);
  const link = body.link === undefined ? (it.link ?? '') : String(body.link ?? '').trim().slice(0, 500);
  if (link && !/^https:\/\/[^\s]+$/.test(link)) throw new HttpError(422, 'Links must start with https://', { link: 'Links must start with https://' });
  await env.DB.prepare('UPDATE order_items SET stage = ?, note = ?, link = ?, updated_at = ? WHERE id = ?').bind(stage, note || null, link || null, nowIso(), it.id).run();
  const what = `${it.name}${it.design_code ? ` · ${it.design_code}` : ''}`;
  if (stage !== it.stage) await addEvent(env, ref, 'admin', 'item', `${what}: ${it.stage} → ${stage}`, stage);
  else if (link !== (it.link ?? '')) await addEvent(env, ref, 'admin', 'item', `${what}: link ${link ? 'saved' : 'removed'}`);
}

/** Whether the order has anything to draft: not for a cart of only Canva templates (their link is the product). */
export async function needsDraft(env: Env, o: Row) {
  if (o.package !== 'products') return true;
  const items = await trackItems(env, o);
  return !items.length || items.some((i) => !i.canva);
}

/**
 * The products for Track Order. The Canva template link and the after-purchase steps only once the payment is
 * confirmed (and the order isn't cancelled); a product's own link only once it is Delivered.
 */
export async function trackItems(env: Env, o: Row) {
  const rows = await env.DB.prepare('SELECT * FROM order_items WHERE ref = ? ORDER BY pos').bind(o.ref).all<Row>();
  if (!rows.results.length) return [];
  const paid = o.payment_status === 'Payment Confirmed' && o.progress !== 'Cancelled';
  const canva = paid ? rows.results.filter((i) => i.fulfilment === 'canva') : [];
  const [designs, products] = canva.length ? await Promise.all([
    env.DB.prepare(`SELECT code, private FROM library_designs WHERE code IN (${canva.map(() => '?').join(',')})`).bind(...canva.map((i) => i.design_code)).all<Row>(),
    env.DB.prepare(`SELECT slug, private FROM products WHERE slug IN (${canva.map(() => '?').join(',')})`).bind(...canva.map((i) => i.product)).all<Row>(),
  ]) : [{ results: [] as Row[] }, { results: [] as Row[] }];
  const link = new Map(designs.results.map((d) => [d.code, parse<{ canvaLink?: string }>(d.private, {}).canvaLink]));
  const steps = new Map(products.results.map((p) => [p.slug, parse<{ afterPurchase?: string }>(p.private, {}).afterPurchase]));
  // Design-first ordering: products the studio makes have no design of their own; they match the invitation design.
  const style = parse<CartRecord | null>(o.cart, null)?.style;
  return rows.results.map((i) => {
    const isCanva = i.fulfilment === 'canva';
    return {
      name: i.name, option: i.option_label || '',
      design: i.design_code ? `${i.design_code}${i.design_name ? ` · ${i.design_name}` : ''}` : !isCanva && style ? `Custom-designed to match ${style.code} · ${style.name}` : '',
      inBundle: !!i.in_bundle, canva: isCanva,
      stage: isCanva ? (paid ? 'Ready' : 'After payment') : i.stage,
      link: !isCanva && i.stage === 'Delivered' && /^https:\/\//.test(i.link ?? '') ? i.link : null,
      canvaLink: isCanva && paid ? link.get(i.design_code) ?? null : null,
      steps: isCanva && paid ? steps.get(i.product) ?? '' : '',
    };
  });
}
