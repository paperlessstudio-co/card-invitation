// /order — the customer order form, for catalogue designs and custom requests.
// Answers are kept in this browser tab while the customer types (sessionStorage, a convenience only); the real
// record is saved on the server: as a draft when they reach "Review", and as an order when they submit.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { site } from '../config/site';
import { PackagePrice } from '../components/ui';
import { Watermark } from '../components/Media';
import { collections } from '../data/collections';
import { addonFits, addonPrice, addons, byCode, customPricing, designPackages, onPromo, colourOptions, designs, money, packagePrice, packages, priceFrom, promoFor, subsOf, type Design } from '../data/catalogue';
import { useSeo } from '../lib/seo';
import { asset, cx } from '../lib/util';
import { ApiError, post, prepareFile, uploadFile, type UploadKind } from './api';
import {
  EVENT_TYPES, LIMITS, bundleInvite, cartProduct, emptyOrder, hasInvite, isCoupleEvent, needsDesign, needsWork, normaliseThreads, orderBundle, packageLabel, priceOrder, validateOrder,
  type OrderInput, type OrderPart, type PriceLine,
} from './shared';
import { shopOn, invitationDesigns, bundleItemNames, bundleSaving } from '../data/shop';
import { bundleLabel, bundlePrice } from '../data/packages';
import { picksDesign, type Bundle } from '../data/products';
import { INSPIRATION_NOTE, ProductQuestions, StepBundle, StepExtras, asksPhotos, buyableProducts, canvaOnly, cartRows, detailRows, linkedProduct, packagesFor, startPicks } from './CartSteps';
import { Alert, Choice, Field, Note, PaymentBox, Uploader, focusFirstError, localToday, niceDate, workdaysFromToday, type UploadItem } from './parts';

const STORE = 'ps-order-v1';
export const LAST_ORDER = 'ps-last-order';

interface Draft { ref: string; token: string; total: number; lines: PriceLine[]; estimate: boolean; original?: number; discount?: number }
/** How the customer buys after choosing the design (design-first ordering): an All-in-One package or Build Your Own. */
type Way = '' | 'bundle' | 'build';
interface State { step: number; order: OrderInput; refs: UploadItem[]; receipt: UploadItem | null; terms: boolean; draft: Draft | null; reviewed: boolean; picking: boolean; from: string; way: Way }
const fresh = (): State => ({ step: 1, order: emptyOrder(), refs: [], receipt: null, terms: false, draft: null, reviewed: false, picking: false, from: '', way: '' });

type StepId = OrderPart | 'review' | 'receipt';
/**
 * The steps an order goes through. Invitation-only orders: the same 6 steps as always (5 for custom requests).
 * While the new products are on the website (design-first ordering, owner 2026-12-19): 1 you · 2 the invitation
 * design · 3 "How would you like to order?" (All-in-One package or Build Your Own) · 4 add more / build the collection
 * · 5 details · review & pay. An order of Canva templates only skips step 3, and its details step when nothing needs
 * to be filled in.
 */
function stepIdsFor(o: OrderInput, shop: boolean): StepId[] {
  if (o.type === 'custom') return ['you', 'design', 'package', 'details', 'review'];
  const invite = hasInvite(o);
  const ids: StepId[] = ['you', 'design'];
  if (invite || o.bundle || (shop && needsDesign(o))) ids.push('package');
  if (shop) ids.push('extras');
  if (invite || needsWork(o)) ids.push('details');
  ids.push('review', 'receipt');
  return ids;
}
const designFirst = (o: OrderInput) => o.type === 'catalogue' && shopOn();
const stepTitle = (id: StepId, o: OrderInput) => ({
  you: 'Tell us about you', design: designFirst(o) && !canvaOnly(o) ? 'Choose your invitation design' : 'What would you like to order?',
  package: designFirst(o) ? 'How would you like to order?' : o.bundle ? 'Your package' : 'Choose your package',
  extras: o.bundle ? 'Add more to your package' : canvaOnly(o) ? 'Choose your templates' : designFirst(o) ? 'Build your collection' : 'Add more to your order',
  details: hasInvite(o) ? 'Your invitation details' : 'Your details', review: o.type === 'custom' ? 'Review your request' : 'Review & payment', receipt: 'Payment receipt',
})[id];
const stepLabel = (id: StepId, o: OrderInput) => ({
  you: 'Your details', design: 'Design', package: designFirst(o) ? 'How to order' : 'Package', extras: o.bundle || !designFirst(o) || canvaOnly(o) ? 'Extras' : 'Collection',
  details: hasInvite(o) ? 'Invitation details' : 'Details', review: o.type === 'custom' ? 'Review & submit' : 'Review & pay', receipt: 'Payment receipt',
})[id];
/** Which step a field belongs to, to send the customer back to the right place if the server finds a problem. */
const partOf = (key: string): StepId => (key.startsWith('you.') ? 'you' : key.startsWith('design.') || key.startsWith('custom.') || key === 'refs' || key === 'bundle' ? 'design'
  : key === 'pkg' || key === 'way' || key.startsWith('picks.') ? 'package' : key === 'items' || key.startsWith('items.') ? 'extras' : key.startsWith('ev.') || key.startsWith('details.') ? 'details' : 'review');
const shortName = (d: Design) => d.name.replace(/^(Wedding|Engagement|Birthday|Aqiqah|Gender Reveal|Baby Shower) /, '');
const thumbOf = (d: Design, colour?: string) => { const o = colourOptions(d).find((c) => c.name === colour); return asset(o?.thumb ?? d.colourways[0].thumb); };

/** Reads ?code=W02&package=video&addons=rsvp&colour=… or ?type=custom&from=w02 into a new order. */
function fromLink(q: URLSearchParams): State | null {
  const s = fresh();
  const code = (q.get('code') || '').toUpperCase();
  const d = code ? byCode(code) : undefined;
  if (d) {
    const offered = designPackages(d);
    const pkg = offered.some((p) => p.id === q.get('package')) ? q.get('package')! : (offered.find((p) => p.id === 'video-image') ?? offered[0]).id;
    const colour = colourOptions(d).find((c) => c.name === q.get('colour'))?.name ?? colourOptions(d)[0].name;
    s.order = { ...s.order, type: 'catalogue', design: { code: d.code, colour }, pkg, addons: (q.get('addons') || '').split(',').filter((id) => addons.some((a) => a.id === id) && addonFits(id, pkg, d)) };
    s.from = d.code;
    return s;
  }
  // From a product page (new products) or a package page.
  // Design-first ordering: a product the studio makes starts with "which invitation design should it match?" and
  // Build Your Own (no invitation unless the customer adds one); a Canva template keeps its own design.
  const p = linkedProduct(q.get('product'));
  if (p) {
    const design = picksDesign(p) ? (q.get('design') || '').toUpperCase() : '';
    s.order = { ...s.order, invite: false, pkg: '', items: [{ product: p.slug, design, option: q.get('option') || p.variations[0]?.id || '' }] };
    if (!picksDesign(p)) s.way = 'build';
    return s;
  }
  const b = q.get('bundle') ? orderBundle({ bundle: q.get('bundle')! }) : undefined;
  if (b && b.status === 'available') {
    const inv = bundleInvite(b);
    s.order = startPicks({ ...s.order, bundle: b.slug, invite: true, pkg: inv?.pkg ?? '' });
    s.way = 'bundle';
    return s;
  }
  if (q.get('type') === 'custom') {
    const ref = byCode((q.get('from') || '').toUpperCase());
    s.order = { ...s.order, type: 'custom', custom: { ...s.order.custom, desc: ref ? `I like ${ref.code} · ${ref.name}, with these changes: ` : '' } };
    return s;
  }
  return null;
}

export default function OrderPage() {
  useSeo({ title: 'Order your invitation', description: `Order a digital invitation from ${site.name}: choose a design and package, add your event details, pay by DuitNow QR and upload your receipt. Custom designs by quotation.`, path: '/order' });
  const nav = useNavigate();
  const [s, setS] = useState<State>(fresh);
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [upErr, setUpErr] = useState<Record<string, string>>({});
  const top = useRef<HTMLDivElement>(null);

  // Start: a link from a design or the custom page starts a new order; otherwise continue where the customer was.
  useEffect(() => {
    const linked = fromLink(new URLSearchParams(window.location.search));
    if (linked) { setS(linked); nav('/order', { replace: true }); }
    else {
      try { const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null'); if (saved?.order) setS({ ...fresh(), ...saved, order: { ...emptyOrder(), ...saved.order } }); } catch { /* start fresh */ }
    }
    setReady(true);
  }, [nav]);
  useEffect(() => {
    if (!ready) return;
    const keep = (u: UploadItem) => ({ key: u.key, name: u.name, size: u.size, mime: u.mime, id: u.id, progress: 100 });
    try { sessionStorage.setItem(STORE, JSON.stringify({ ...s, refs: s.refs.filter((u) => u.id).map(keep), receipt: s.receipt?.id ? keep(s.receipt) : null })); } catch { /* private mode */ }
  }, [s, ready]);

  const o = s.order, custom = o.type === 'custom';
  const ids = stepIdsFor(o, shopOn());
  const steps = ids.map((id) => stepLabel(id, o));
  const stepN = Math.min(s.step, ids.length);
  const cur = ids[stepN - 1];
  const at = (id: StepId) => Math.max(1, ids.indexOf(id) + 1 || ids.indexOf('review') + 1);
  const stepOf = (key: string) => at(partOf(key));
  const d = custom || !hasInvite(o) ? undefined : byCode(o.design.code);
  // The design the products are custom-designed to match: the invitation, or the style reference without one.
  const look = custom ? undefined : byCode(o.design.code);
  const priced = priceOrder(o);
  const set = (fn: (st: State) => State) => setS((st) => fn(st));
  const edit = (fn: (ord: OrderInput) => OrderInput) => set((st) => ({ ...st, order: fn(st.order), draft: st.draft }));
  const field = <G extends 'you' | 'custom' | 'ev'>(g: G, k: keyof OrderInput[G]) => ({
    id: `o-${g}-${String(k)}`, value: o[g][k] as unknown as string, error: errors[`${g}.${String(k)}`],
    onChange: (v: string) => { edit((ord) => ({ ...ord, [g]: { ...ord[g], [k]: v } })); if (errors[`${g}.${String(k)}`]) setErrors(({ [`${g}.${String(k)}`]: _, ...rest }) => rest); },
  });
  const goto = (n: number) => { set((st) => ({ ...st, step: n })); setFormError(''); requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' })); };

  /* ---------- uploads ---------- */
  const patchUpload = useCallback((kind: UploadKind, key: string, patch: Partial<UploadItem>) => set((st) => kind === 'receipt'
    ? { ...st, receipt: st.receipt?.key === key ? { ...st.receipt, ...patch } : st.receipt }
    : { ...st, refs: st.refs.map((u) => (u.key === key ? { ...u, ...patch } : u)) }), []);
  const addFiles = async (kind: UploadKind, files: File[]) => {
    setUpErr((e) => ({ ...e, [kind]: '' }));
    let room = LIMITS.references - s.refs.length;
    for (const raw of kind === 'receipt' ? files.slice(0, 1) : files) {
      if (kind === 'reference' && room-- <= 0) { setUpErr((e) => ({ ...e, reference: `Up to ${LIMITS.references} pictures.` })); break; }
      const file = await prepareFile(raw, kind);
      if (typeof file === 'string') { room++; setUpErr((e) => ({ ...e, [kind]: file })); continue; }
      const item: UploadItem = { key: Math.random().toString(36).slice(2), name: file.name, size: file.size, mime: file.type, progress: 0, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined };
      set((st) => (kind === 'receipt' ? { ...st, receipt: item } : { ...st, refs: [...st.refs, item] }));
      if (kind === 'receipt') setErrors(({ receipt: _, ...rest }) => rest);
      uploadFile(file, kind, (p) => patchUpload(kind, item.key, { progress: p }))
        .then((r) => patchUpload(kind, item.key, { id: r.id, progress: 100 }))
        .catch((e: ApiError) => patchUpload(kind, item.key, { error: e.message }));
    }
  };
  const removeFile = (kind: UploadKind, key: string) => set((st) => (kind === 'receipt' ? { ...st, receipt: null } : { ...st, refs: st.refs.filter((u) => u.key !== key) }));

  /* ---------- moving between steps ---------- */
  const showErrors = (e: Record<string, string>) => { setErrors(e); focusFirstError(); };
  const saveDraft = async () => {
    const res = await post<{ ref: string; token: string | null; total: number; lines: PriceLine[]; estimate: boolean }>('/api/orders/draft',
      { ref: s.draft?.ref, token: s.draft?.token, order: { ...o, refs: s.refs.filter((u) => u.id).map((u) => u.id) } });
    set((st) => ({ ...st, step: at('review'), reviewed: true, draft: { ref: res.ref, token: res.token ?? st.draft!.token, total: res.total, lines: res.lines, estimate: res.estimate } }));
  };
  const toReview = async () => {
    const e = validateOrder(o, localToday());
    if (s.refs.some((u) => !u.id && !u.error)) e.refs = 'Please wait for your pictures to finish uploading.';
    if (Object.keys(e).length) { const first = Math.min(...Object.keys(e).map(stepOf)); set((st) => ({ ...st, step: first })); showErrors(e); return; }
    setBusy(true); setFormError('');
    try { await saveDraft(); setErrors({}); requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' })); }
    catch (err) {
      const ae = err as ApiError;
      if (Object.keys(ae.fields).length) { set((st) => ({ ...st, step: Math.min(...Object.keys(ae.fields).map(stepOf)) })); showErrors(ae.fields); }
      setFormError(ae.message);
    } finally { setBusy(false); }
  };
  const next = async () => {
    setFormError('');
    if (cur !== 'review' && cur !== 'receipt') {
      const e = validateOrder(o, localToday(), cur);
      if ((cur === 'design' || cur === 'details') && s.refs.some((u) => !u.id && !u.error)) e.refs = 'Please wait for your pictures to finish uploading.';
      if (cur === 'package' && designFirst(o) && !o.bundle) {
        const offered = packagesFor(look).length > 0;
        if (offered && !s.way) e.way = 'Please choose an All-in-One Package or Build Your Own Collection.';
        else if (s.way === 'bundle' && offered) e.way = 'Please choose a package, or choose Build Your Own Collection.';
      }
      if (Object.keys(e).length) return showErrors(e);
      setErrors({});
      if (ids[stepN] === 'review') return toReview();
      return goto(stepN + 1);
    }
    if (cur === 'review' && !custom) {
      if (!s.terms) return showErrors({ terms: 'Please agree to the Terms & Conditions to continue.' });
      return goto(at('receipt'));
    }
  };
  const submit = async () => {
    setFormError('');
    if (!s.terms) { if (custom) return showErrors({ terms: 'Please agree to the Terms & Conditions to continue.' }); return goto(at('review')); }
    if (!custom) {
      // The receipt is optional: without one the order is saved as Awaiting Payment and the receipt can be
      // uploaded later on Track Order.
      if (s.receipt && !s.receipt.id && !s.receipt.error) return showErrors({ receipt: 'Please wait for your receipt to finish uploading.' });
    }
    if (!s.draft) return toReview();
    setBusy(true);
    try {
      const res = await post<{ ref: string; type: string; payment: string }>('/api/orders/submit', { ref: s.draft.ref, token: s.draft.token, receipt: s.receipt?.id, terms: true });
      try {
        sessionStorage.setItem(LAST_ORDER, JSON.stringify({ ref: res.ref, type: res.type, payment: res.payment, total: s.draft.total, phone: o.you.phone }));
        sessionStorage.removeItem(STORE);
      } catch { /* private mode */ }
      nav('/order/success');
    } catch (err) {
      const ae = err as ApiError;
      if (ae.fields.receipt) { set((st) => ({ ...st, step: at('receipt') })); showErrors(ae.fields); }
      setFormError(ae.message);
      setBusy(false);
    }
  };

  /* ---------- render ---------- */
  const last = stepN === steps.length;
  const reviewN = at('review');
  // Before every design is chosen a package still shows its price.
  const bundleOnly = o.bundle && orderBundle(o)?.status === 'available' ? bundlePrice(orderBundle(o)!)?.price ?? null : null;
  const total = stepN >= reviewN && s.draft ? s.draft.total : priced?.total ?? bundleOnly;
  return (
    <div className="pb-32">
      <div ref={top} className="mx-auto max-w-[640px] scroll-mt-24 px-4 pt-8 sm:pt-12">
        <p className="eyebrow">Order · paperlessstudio.co</p>
        <h1 className="mt-3 font-serif text-[2.4rem] leading-[1.05] sm:text-[3rem]">{stepTitle(cur, o)}</h1>
        <div className="mt-5 flex gap-1" aria-hidden>{steps.map((_, i) => <span key={i} className={cx('h-[3px] flex-1', i < stepN ? 'bg-ink' : 'bg-line')} />)}</div>
        <div className="mt-2 flex items-center justify-between text-[0.88rem] text-ink-soft">
          <span>Step {stepN} of {steps.length} · {steps[stepN - 1]}</span>
          {stepN > 1 && <button type="button" onClick={() => goto(stepN - 1)} className="btn btn-ghost !min-h-10 !text-[0.7rem]">Back</button>}
        </div>
        {!ready ? <p className="mt-10 text-ink-soft">Loading the order form…</p> : (
          <div key={cur} className="fade-in" data-step={cur}>
            {cur === 'you' && <StepYou s={s} field={field} />}
            {cur === 'design' && <StepDesign s={s} set={set} errors={errors} field={field} addFiles={addFiles} removeFile={removeFile} upErr={upErr} />}
            {cur === 'package' && (designFirst(o)
              ? <StepHowToOrder s={s} set={set} d={look} edit={edit} errors={errors} />
              : o.bundle ? <StepBundle o={o} d={d} edit={edit} errors={errors} /> : <StepPackage s={s} d={d} edit={edit} />)}
            {cur === 'extras' && <StepExtras o={o} d={look} edit={edit} errors={errors} />}
            {cur === 'details' && <StepDetails s={s} field={field} addFiles={addFiles} removeFile={removeFile} upErr={upErr} errors={errors} edit={edit} setErrors={setErrors} />}
            {cur === 'review' && s.draft && <StepReview s={s} d={d} goto={(id) => { set((st) => ({ ...st, reviewed: true })); goto(at(id)); }} setTerms={(v) => { set((st) => ({ ...st, terms: v })); if (v) setErrors(({ terms: _, ...r }) => r); }} error={errors.terms} />}
            {cur === 'receipt' && s.draft && (
              <>
                <p className="mt-6 text-ink-soft">Upload the receipt or screenshot of your <strong className="font-medium text-ink">{money(s.draft.total)}</strong> payment for order <strong className="font-medium text-ink">{s.draft.ref}</strong>.</p>
                <p className="mt-2 text-[0.92rem] text-ink-soft">Can’t upload your receipt now? You can still submit your order, then upload the receipt on <strong className="font-medium text-ink">Track Order</strong> with your order number.</p>
                <div className="mt-5" data-error={errors.receipt ? 'true' : undefined} tabIndex={-1}>
                  <Uploader kind="receipt" label="Tap to choose your receipt" items={s.receipt ? [s.receipt] : []} onAdd={(f) => addFiles('receipt', f)} onRemove={(k) => removeFile('receipt', k)} error={errors.receipt || upErr.receipt} />
                </div>
                <Note>{s.receipt?.id
                  ? <>Your payment status will be <strong className="font-medium text-ink">Pending Verification</strong> until we check it. Uploading a receipt doesn’t confirm the payment by itself.</>
                  : <>Without a receipt here, please upload it later on Track Order with your order number. We start your invitation after your payment is verified.</>}</Note>
              </>
            )}
            {s.reviewed && stepN < reviewN && (
              <button type="button" onClick={toReview} disabled={busy} className="btn btn-outline mt-8 w-full">Save and return to review</button>
            )}
            {formError && <Alert>{formError}</Alert>}
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-[640px] items-center gap-3">
          <div className="mr-auto leading-tight" aria-live="polite">
            <span className="block text-[0.68rem] uppercase tracking-[0.16em] text-ink-soft">{custom ? (stepN >= reviewN ? 'Quotation pending · from' : 'Starting from') : 'Total'}</span>
            <span className="font-serif text-[1.9rem] leading-none" data-testid="order-total">{total != null ? money(total) : '—'}</span>
          </div>
          {last
            ? <button type="button" onClick={submit} disabled={busy || !ready} className="btn btn-solid !min-h-12">{busy ? 'Submitting…' : custom ? 'Submit request' : s.receipt?.id ? 'Submit order' : 'Submit without receipt'}</button>
            : <button type="button" onClick={next} disabled={busy || !ready} className="btn btn-solid !min-h-12">{busy ? 'Saving…' : cur === 'review' ? 'Continue' : ids[stepN] === 'review' ? 'Review order' : 'Continue'}</button>}
        </div>
      </div>
    </div>
  );
}

/* ================= steps ================= */

type FieldFn = <G extends 'you' | 'custom' | 'ev'>(g: G, k: keyof OrderInput[G]) => { id: string; value: string; error?: string; onChange: (v: string) => void };
type SetFn = (fn: (st: State) => State) => void;

function StepYou({ s, field }: { s: State; field: FieldFn }) {
  const d = s.from ? byCode(s.from) : undefined;
  return (
    <>
      {s.order.bundle && orderBundle(s.order) && (
        <div className="mt-6 border border-line bg-white p-3 text-[0.92rem]" data-testid="ordering-bundle"><span className="eyebrow block !text-[0.6rem]">You’re ordering</span><strong className="font-medium">{bundleLabel(orderBundle(s.order)!)}</strong></div>
      )}
      {!s.order.bundle && !s.order.invite && s.order.items.length > 0 && (
        <div className="mt-6 border border-line bg-white p-3 text-[0.92rem]"><span className="eyebrow block !text-[0.6rem]">You’re ordering</span><strong className="font-medium">{s.order.items.map((i) => cartProduct(i.product)?.name ?? i.product).join(', ')}</strong></div>
      )}
      {d && s.order.design.code === d.code && !s.order.bundle && (
        <div className="mt-6 flex items-center gap-4 border border-line bg-white p-3">
          <img src={thumbOf(d, s.order.design.colour)} alt="" className="h-20 w-auto" />
          <p className="text-[0.92rem]"><span className="eyebrow block !text-[0.6rem]">You’re ordering</span><strong className="font-medium">{d.code} · {d.name}</strong><br /><span className="text-ink-soft">{packageLabel(s.order.pkg)}</span></p>
        </div>
      )}
      <p className="mt-6 text-ink-soft">We use these details only to contact you about this order.</p>
      <Field label="Full name" required autoComplete="name" {...field('you', 'name')} />
      <Field label="Contact number" required type="tel" inputMode="tel" autoComplete="tel" placeholder="012-345 6789" help="You’ll use this with your order number to track your order." {...field('you', 'phone')} />
      <Field label="Email address" type="email" inputMode="email" autoComplete="email" {...field('you', 'email')} />
      <Field label="Threads username" required placeholder="@yourname" help="Only used if we need to reach you about a problem. Your draft, changes and final files are all on Track Order. You can also paste your profile link." {...field('you', 'threads')} />
      <p className="mt-6 text-[0.84rem] text-ink-soft">Privacy: your details, pictures and receipt are kept privately and used only to make and deliver your invitation.</p>
    </>
  );
}

function StepDesign({ s, set, errors, field, addFiles, removeFile, upErr }: {
  s: State; set: SetFn; errors: Record<string, string>; field: FieldFn; addFiles: (k: UploadKind, f: File[]) => void; removeFile: (k: UploadKind, key: string) => void; upErr: Record<string, string>;
}) {
  const o = s.order;
  const d = byCode(o.design.code);
  const b = orderBundle(o);
  const inv = bundleInvite(b);
  const invProduct = inv ? cartProduct(inv.product) : undefined;
  // With a package: only the designs of its invitation, offering its part.
  const allowed = invProduct ? invitationDesigns(invProduct).filter((x) => designPackages(x).some((p) => p.id === inv!.pkg)) : null;
  const [coll, setColl] = useState(() => d?.collection ?? collections[0].slug);
  const [sub, setSub] = useState('');
  const subs = subsOf(coll).filter((x) => designs.some((y) => y.collection === coll && y.sub === x.slug));
  // Decision D3 (owner, 2026-12-19): an order without an invitation design is only for Canva templates; everything the
  // studio makes is custom-designed to match the invitation design chosen here.
  const templatesShop = shopOn() && buyableProducts('canva').length > 0;
  const templates = canvaOnly(o);
  const made = o.items.map((i) => cartProduct(i.product)).filter((p) => p && !picksDesign(p)).map((p) => p!.name);
  const setType = (type: OrderInput['type'], invite = true) => set((st) => ({ ...st, way: type === 'custom' ? '' : st.way, order: {
    ...st.order, type, invite, bundle: type === 'custom' || !invite ? '' : st.order.bundle, pkg: invite && st.order.pkg === 'products' ? 'video-image' : st.order.pkg,
    // Canva templates only: no design to match, and only templates in the cart.
    ...(type === 'catalogue' && !invite ? { design: { code: '', colour: '' }, picks: [], items: st.order.items.filter((i) => { const p = cartProduct(i.product); return !!p && picksDesign(p); }) } : {}),
  }, draft: null, receipt: null }));
  const dropBundle = () => set((st) => ({ ...st, way: '', order: { ...st.order, bundle: '', picks: [], pkg: st.order.pkg || 'video-image' }, draft: null }));
  const pick = (x: Design) => set((st) => ({ ...st, picking: false, order: { ...st.order, design: { code: x.code, colour: colourOptions(x)[0].name } } }));
  return (
    <>
      {b ? (
        <div className="mt-6 border border-line bg-white p-4" data-testid="design-bundle">
          <p className="eyebrow !text-[0.62rem]">All-in-One package</p>
          <p className="mt-1 font-medium">{bundleLabel(b)}</p>
          <p className="mt-1 text-[0.88rem] text-ink-soft">{inv ? `Choose the design of your ${invProduct?.name ?? 'invitation'} below. Everything in the package is custom-designed to match it.` : 'Choose the invitation design everything in this package should match.'}</p>
          <button type="button" onClick={dropBundle} className="btn btn-ghost mt-2 !min-h-10 !px-0 !text-[0.68rem]">Remove package</button>
        </div>
      ) : (
        <fieldset className="mt-6">
          <legend className="sr-only">Order type</legend>
          <div className="grid gap-2.5">
            <Choice name="type" checked={o.type === 'catalogue' && !templates} onSelect={() => setType('catalogue')} title="Existing catalogue design"
              text={shopOn() ? 'Choose one of our invitation designs. Your matching stationery is custom-designed in the same style.' : 'Choose one of our designs and personalise it.'} />
            <Choice name="type" checked={o.type === 'custom'} onSelect={() => setType('custom')} title="Custom invitation design" text={`Designed from your idea. From ${money(customPricing.from)}, price confirmed by quotation.`} />
            {(templatesShop || templates) && <Choice name="type" checked={templates} onSelect={() => setType('catalogue', false)} title="Editable Canva templates only" text="Templates you edit yourself in Canva, without an invitation from us." />}
          </div>
        </fieldset>
      )}

      {templates && <Note>Choose your templates in the next step.</Note>}
      {o.type === 'catalogue' && !templates && !b && made.length > 0 && <Note>Choose the invitation design your {made.join(', ')} should match. You can add the invitation itself in the next step, or skip it.</Note>}

      {o.type === 'catalogue' && !templates && (
        <>
          {d && !s.picking && (
            <div className="mt-6 border border-line bg-white p-4">
              <p className="eyebrow !text-[0.62rem]">{s.from === d.code ? 'Selected from the catalogue' : 'Your selection'}</p>
              <div className="mt-3 grid grid-cols-[96px_minmax(0,1fr)] gap-4">
                <img src={thumbOf(d, o.design.colour)} alt={d.name} className="w-full border border-line" />
                <div>
                  <p className="font-medium">{d.code} · {d.name}</p>
                  <p className="text-[0.88rem] text-ink-soft">{d.occasion}{!b && priceFrom(d) !== null && ` · from ${money(priceFrom(d)!)}`}</p>
                  {colourOptions(d).length > 1 ? (
                    <fieldset className="mt-3">
                      <legend className="text-[0.88rem]">Colour theme</legend>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {colourOptions(d).map((c) => (
                          <button key={c.name} type="button" aria-pressed={o.design.colour === c.name} onClick={() => set((st) => ({ ...st, order: { ...st.order, design: { ...st.order.design, colour: c.name } } }))}
                            className={cx('min-h-10 max-w-full border px-3 py-1.5 text-left text-[0.86rem]', o.design.colour === c.name ? 'border-ink bg-ink text-paper' : 'border-line bg-paper hover:border-ink/50')}>
                            {c.name}{c.asShown ? ' (as shown)' : ''}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ) : <p className="mt-2 text-[0.88rem]">Colour theme: {colourOptions(d)[0].name} (as shown)</p>}
                  <button type="button" onClick={() => set((st) => ({ ...st, picking: true }))} className="btn btn-ghost mt-3 !min-h-10 !text-[0.68rem]">Choose another design</button>
                </div>
              </div>
            </div>
          )}
          {(!d || s.picking) && allowed && (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="bundle-designs">
              {allowed.map((x) => (
                <li key={x.code}>
                  <button type="button" onClick={() => pick(x)} aria-pressed={x.code === o.design.code}
                    className={cx('block w-full overflow-hidden border bg-white text-left', x.code === o.design.code ? 'border-ink outline outline-1 outline-ink' : 'border-line hover:border-taupe')}>
                    <span className="relative block aspect-[9/14] overflow-hidden bg-cream"><img src={asset(x.colourways[0].thumb)} alt="" loading="lazy" className="size-full object-cover object-top" /><Watermark /></span>
                    <span className="block px-2.5 py-2 text-[0.86rem] leading-snug"><strong className="block font-medium">{x.code}</strong>{shortName(x)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(!d || s.picking) && !allowed && (
            <>
              <p className="mt-6">Browse by collection</p>
              <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Collections">
                {collections.map((c) => <button key={c.slug} type="button" aria-pressed={coll === c.slug} onClick={() => { setColl(c.slug); setSub(''); }} className="chip shrink-0 !min-h-10">{c.name}</button>)}
              </div>
              {subs.length > 1 && (
                <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Styles" data-testid="order-subs">
                  <button type="button" aria-pressed={!sub} onClick={() => setSub('')} className="chip shrink-0 !min-h-9 !text-[0.8rem]">All</button>
                  {subs.map((x) => <button key={x.slug} type="button" aria-pressed={sub === x.slug} onClick={() => setSub(x.slug)} className="chip shrink-0 !min-h-9 !text-[0.8rem]">{x.name}</button>)}
                </div>
              )}
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {designs.filter((x) => x.collection === coll && (!sub || x.sub === sub)).map((x) => (
                  <li key={x.code}>
                    <button type="button" onClick={() => pick(x)} aria-pressed={x.code === o.design.code}
                      className={cx('block w-full overflow-hidden border bg-white text-left', x.code === o.design.code ? 'border-ink outline outline-1 outline-ink' : 'border-line hover:border-taupe')}>
                      <span className="relative block aspect-[9/14] overflow-hidden bg-cream"><img src={asset(x.colourways[0].thumb)} alt="" loading="lazy" className="size-full object-cover object-top" /><Watermark /></span>
                      <span className="block px-2.5 py-2 text-[0.86rem] leading-snug"><strong className="block font-medium">{x.code}</strong>{shortName(x)}{priceFrom(x) !== null && <span className="block text-ink-soft">from {money(priceFrom(x)!)}</span>}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {errors['design.code'] && <p data-error="true" tabIndex={-1} role="alert" className="mt-3 text-[0.86rem] text-[#a5552f]">{errors['design.code']}</p>}
          {!b && <p className="mt-5 text-[0.86rem] text-ink-soft">Want different colours or your own idea? Choose <strong className="font-medium text-ink">Custom invitation design</strong> above.</p>}
        </>
      )}

      {o.type === 'custom' && (
        <>
          <Note>Custom invitations start from <strong className="font-medium text-ink">{money(customPricing.from)}</strong>. <strong className="font-medium text-ink">{site.pricing.custom.rsvpNote}</strong> Your quotation appears on Track Order first; you pay only after you approve it.</Note>
          <Field label="Describe the design you’d like" required area rows={5} placeholder="e.g. a soft garden arch with roses, our photo in the middle…" {...field('custom', 'desc')} />
          <Field label="Preferred theme" placeholder="e.g. garden, songket, fairytale" {...field('custom', 'theme')} />
          <Field label="Colour palette" placeholder="e.g. sage green, ivory and gold" {...field('custom', 'palette')} />
          <div className="mt-5" data-error={errors.refs ? 'true' : undefined} tabIndex={-1}>
            <p className="text-[0.92rem]">Reference pictures <span className="text-taupe">(optional)</span></p>
            <div className="mt-1.5"><Uploader kind="reference" multiple label="Tap to add pictures" items={s.refs} onAdd={(f) => addFiles('reference', f)} onRemove={(k) => removeFile('reference', k)} error={errors.refs || upErr.reference} /></div>
          </div>
        </>
      )}
    </>
  );
}

/**
 * The invitation package (Digital E-Card / Animated Video Invitation / Digital Invitation Bundle) and its add-ons. In Build Your Own (design-first ordering) it can
 * also offer "No invitation" (decision D2): only the products, custom-designed to match the chosen design.
 */
function StepPackage({ s, d, edit, noInvite = false, legend }: { s: State; d?: Design; edit: (fn: (o: OrderInput) => OrderInput) => void; noInvite?: boolean; legend?: string }) {
  const o = s.order, custom = o.type === 'custom', invite = custom || o.invite;
  const choose = (pkg: string) => edit((ord) => ({ ...ord, invite: true, pkg, addons: ord.addons.filter((id) => addonFits(id, pkg, custom ? undefined : d)) }));
  const toggle = (id: string) => edit((ord) => ({ ...ord, addons: ord.addons.includes(id) ? ord.addons.filter((x) => x !== id) : [...ord.addons, id] }));
  return (
    <>
      <fieldset className="mt-6">
        <legend className={legend ? 'text-[0.92rem]' : 'sr-only'}>{legend ?? 'Package'}</legend>
        <div className={cx('grid gap-2.5', legend && 'mt-2')}>
          {(custom || !d ? packages : designPackages(d)).map((p) => {
            const price = custom ? customPricing.packages[p.id] : d ? packagePrice(d, p.id) : null;
            const promo = !custom && d && onPromo(d, p.id);
            return <Choice key={p.id} name="pkg" checked={invite && o.pkg === p.id} onSelect={() => choose(p.id)} title={promo ? `${p.label} · ${promoFor(d!, p.id)?.badge ?? 'Promo'}` : p.label} text={p.text}
              price={price != null ? (promo ? <PackagePrice d={d!} id={p.id} /> : <>{custom && <span className="mr-1 font-sans text-[0.75rem]">from</span>}{money(price)}</>) : null} />;
          })}
          {noInvite && d && <Choice name="pkg" checked={!invite} onSelect={() => edit((ord) => ({ ...ord, invite: false, addons: [] }))} title="No invitation, stationery only"
            text={`Only the items you add next, custom-designed to match ${d.code} · ${d.name}.`} />}
        </div>
      </fieldset>
      {invite && <fieldset className="mt-7">
        <legend className="text-[0.92rem]">Add-ons</legend>
        <div className="mt-2 grid gap-2.5">
          {addons.filter((a) => custom || !d || addonPrice(d, a.id) !== null).map((a) => {
            const fits = addonFits(a.id, o.pkg, custom ? undefined : d);
            const price = custom ? a.price : d ? addonPrice(d, a.id) : null;
            return <Choice key={a.id} kind="checkbox" name={`addon-${a.id}`} checked={fits && o.addons.includes(a.id)} disabled={!fits} onSelect={() => toggle(a.id)}
              title={`Add ${a.label}`} text={fits ? a.text : 'Available with the Animated Video Invitation or the Digital Invitation Bundle.'} price={price != null ? `+${money(price)}` : null} />;
          })}
        </div>
      </fieldset>}
      {custom && <Note>These are starting prices. Your final price comes in your quotation, and you pay only after you approve it.</Note>}
    </>
  );
}

/**
 * Step 3 of design-first ordering (owner, 2026-12-19): with the invitation design chosen, buy an All-in-One package
 * (the studio's Available packages for that design's category, nothing to pick: everything inside is custom-designed
 * to match) or Build Your Own (the invitation part, or none, then the items in the next step). Prices, names and
 * inclusions are the studio's own, read from the live catalogue.
 */
function StepHowToOrder({ s, set, d, edit, errors }: { s: State; set: SetFn; d?: Design; edit: (fn: (o: OrderInput) => OrderInput) => void; errors: Record<string, string> }) {
  const o = s.order;
  const b = orderBundle(o);
  const list = packagesFor(d);
  const shown = b && !list.some((x) => x.slug === b.slug) ? [b, ...list] : list;
  const offered = shown.length > 0;
  const way: Way = b ? 'bundle' : offered ? s.way : 'build';
  const canSkipInvite = buyableProducts('made').length > 0;
  const chooseBundle = (x: Bundle) => set((st) => {
    const inv = bundleInvite(x);
    return { ...st, way: 'bundle', draft: null, order: startPicks({
      ...st.order, bundle: x.slug, invite: true, pkg: inv?.pkg ?? st.order.pkg,
      addons: inv && d ? st.order.addons.filter((id) => addonFits(id, inv.pkg!, d)) : [],
      // Never charged twice: extras that are inside the package are taken out.
      items: st.order.items.filter((i) => !x.items.some((y) => y.product === i.product)),
    }) };
  });
  const toBuild = () => set((st) => ({ ...st, way: 'build', draft: null, order: { ...st.order, bundle: '', picks: [], invite: st.order.bundle ? true : st.order.invite,
    pkg: st.order.pkg && st.order.pkg !== 'products' ? st.order.pkg : 'video-image' } }));
  const toBundle = () => (list.length === 1 ? chooseBundle(list[0]) : set((st) => ({ ...st, way: 'bundle' })));
  const err = errors.way;
  return (
    <>
      {d && <p className="mt-6 text-ink-soft">Your design: <strong className="font-medium text-ink">{d.code} · {d.name}</strong>{o.design.colour ? ` · ${o.design.colour}` : ''}</p>}
      {offered && (
        <fieldset className="mt-5" data-error={err ? 'true' : undefined} tabIndex={-1} data-testid="how-to-order">
          <legend className="sr-only">How would you like to order?</legend>
          <div className="grid gap-2.5">
            <Choice name="way" checked={way === 'bundle'} onSelect={toBundle} title="All-in-One Package"
              text={`A matching set at one price. Everything inside is custom-designed to match ${d?.code ?? 'your design'}: no templates to choose.`} />
            <Choice name="way" checked={way === 'build'} onSelect={toBuild} title="Build Your Own Collection"
              text="Choose your invitation and only the items you need. The total updates as you go." />
          </div>
          {err && <p role="alert" className="mt-2 text-[0.86rem] text-[#a5552f]">{err}</p>}
        </fieldset>
      )}
      {way === 'bundle' && (
        <>
          <fieldset className="mt-7" data-testid="bundle-choices">
            <legend className="text-[0.92rem]">Choose your package</legend>
            <div className="mt-2 grid gap-2.5">
              {shown.map((x) => {
                const bp = bundlePrice(x), saving = bundleSaving(x);
                return <Choice key={x.slug} name="bundle" checked={o.bundle === x.slug} onSelect={() => chooseBundle(x)} title={bundleLabel(x)}
                  text={<>Includes {bundleItemNames(x).join(', ')}.{saving ? <span className="mt-1 block text-mocha">You save {money(saving)} compared with buying separately.</span> : null}</>}
                  price={bp ? (bp.price < bp.regular ? <><s className="mr-1 font-sans text-[0.7em] opacity-60">{money(bp.regular)}</s>{money(bp.price)}</> : money(bp.price)) : null} />;
              })}
            </div>
          </fieldset>
          {b && <StepBundle o={o} d={d} edit={edit} errors={errors} compact />}
        </>
      )}
      {way === 'build' && (
        <>
          <StepPackage s={s} d={d} edit={edit} noInvite={canSkipInvite} legend={offered ? 'Your invitation' : undefined} />
          {canSkipInvite && <Note>Next, add the stationery you need. {INSPIRATION_NOTE}</Note>}
        </>
      )}
    </>
  );
}

function StepDetails({ s, field, addFiles, removeFile, upErr, errors, edit, setErrors }: {
  s: State; field: FieldFn; addFiles: (k: UploadKind, f: File[]) => void; removeFile: (k: UploadKind, key: string) => void; upErr: Record<string, string>; errors: Record<string, string>;
  edit: (fn: (o: OrderInput) => OrderInput) => void; setErrors: (fn: (e: Record<string, string>) => Record<string, string>) => void;
}) {
  const ev = s.order.ev, today = localToday();
  const soon = ev.need && ev.need >= today && ev.need < workdaysFromToday(4);
  const invite = hasInvite(s.order);
  const uploader = (title: string) => (
    <div className="mt-5" data-error={errors.refs ? 'true' : undefined} tabIndex={-1}>
      <p className="text-[0.92rem]">{title} <span className="text-taupe">(optional)</span></p>
      <div className="mt-1.5"><Uploader kind="reference" multiple label="Tap to add pictures" items={s.refs} onAdd={(f) => addFiles('reference', f)} onRemove={(k) => removeFile('reference', k)} error={errors.refs || upErr.reference} /></div>
    </div>
  );
  if (!invite) return (
    <>
      <ProductQuestions o={s.order} edit={edit} errors={errors} setErrors={setErrors} today={today} />
      {asksPhotos(s.order) && uploader('Photos for your products')}
      {needsWork(s.order) && <Field label="When do you need your order?" required type="date" min={today} help="We’ll confirm the date with you." {...field('ev', 'need')} />}
    </>
  );
  return (
    <>
      <Field label="Event type" required options={EVENT_TYPES} {...field('ev', 'type')} />
      {ev.type && (isCoupleEvent(ev.type) ? (
        <>
          <Field label="Bride’s full name" required {...field('ev', 'bride')} />
          <Field label="Groom’s full name" required {...field('ev', 'groom')} />
          <Field label="Bride’s parents" help="Leave blank if you don’t want parents’ names on the invitation." {...field('ev', 'bp')} />
          <Field label="Groom’s parents" {...field('ev', 'gp')} />
        </>
      ) : <Field label={ev.type === 'Other Events' ? 'Event name' : 'Main person’s full name'} required {...field('ev', 'main')} />)}
      <Field label="Event date" required type="date" min={today} help={ev.date && /^\d{4}-\d{2}-\d{2}$/.test(ev.date) ? <strong className="font-medium text-sage-deep">{niceDate(ev.date)}</strong> : 'The day of the week appears after you pick a date.'} {...field('ev', 'date')} />
      <Field label="Event time" required placeholder="e.g. 11:00 am – 4:00 pm" {...field('ev', 'time')} />
      <Field label="Venue & full address" required area rows={3} {...field('ev', 'venue')} />
      <Field label="Additional wording / information" area rows={5} placeholder="Special message, doa, atur cara, RSVP contact…" {...field('ev', 'wording')} />
      <Field label="Colour theme notes" placeholder={s.order.type === 'custom' ? 'Anything to add about colours' : 'Your colour theme from step 2 is already noted'} {...field('ev', 'colours')} />
      <Field label="Music preference" help="For Animated Video Invitations. Song requests are subject to suitability and availability." {...field('ev', 'music')} />
      {s.order.type === 'catalogue' && uploader(asksPhotos(s.order) ? 'Design references and photos' : 'Design references')}
      <Field label="When do you need your invitation?" required type="date" min={today}
        help={`Usually ready ${site.processingTime} after your details are complete and payment is confirmed. Urgent dates can’t be guaranteed; we’ll confirm with you.`} {...field('ev', 'need')} />
      {soon && <Note>That’s sooner than our usual {site.processingTime}. We’ll check if it’s possible and let you know.</Note>}
      {s.order.type === 'catalogue' && <ProductQuestions o={s.order} edit={edit} errors={errors} setErrors={setErrors} today={today} />}
    </>
  );
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="divide-y divide-line border-y border-line text-[0.95rem]">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="grid grid-cols-[38%_minmax(0,1fr)] gap-3 py-2.5"><dt className="text-ink-soft">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>;
}
function Section({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-2 flex items-baseline justify-between"><h2 className="font-serif text-[1.5rem]">{title}</h2><button type="button" onClick={onEdit} className="btn btn-ghost !min-h-10 !text-[0.68rem]">Edit</button></div>
      {children}
    </section>
  );
}

function StepReview({ s, d, goto, setTerms, error }: { s: State; d?: Design; goto: (id: StepId) => void; setTerms: (v: boolean) => void; error?: string }) {
  const o = s.order, custom = o.type === 'custom', ev = o.ev, draft = s.draft!;
  const extras = addons.filter((a) => o.addons.includes(a.id) && addonFits(a.id, o.pkg, custom ? undefined : d));
  const invite = hasInvite(o);
  // Without an invitation, the design the products are custom-designed to match (design-first ordering).
  const look = !custom && !invite ? byCode(o.design.code) : undefined;
  const cart = cartRows(o), answers = detailRows(o);
  return (
    <>
      <Section title="You" onEdit={() => goto('you')}><Rows rows={[['Name', o.you.name], ['Contact number', o.you.phone], ['Email', o.you.email], ['Threads', normaliseThreads(o.you.threads)]]} /></Section>
      <Section title="Order" onEdit={() => goto(o.bundle ? 'package' : 'design')}>
        <Rows rows={[
          ...(invite ? [['Order type', custom ? 'Custom invitation design' : 'Catalogue design'] as [string, string]] : []),
          ...(custom ? [['Your idea', o.custom.desc], ['Theme', o.custom.theme], ['Colours', o.custom.palette]] as [string, string][] : invite ? [['Design', d ? `${d.code} · ${d.name}` : ''], ['Colour theme', o.design.colour]] as [string, string][] : []),
          ...(look ? [['Matching design', `${look.code} · ${look.name} (no invitation)`], ['Colour theme', o.design.colour]] as [string, string][] : []),
          ...(invite && !o.bundle ? [['Package', packageLabel(o.pkg)] as [string, string]] : []),
          ...(invite ? [['Add-ons', extras.map((a) => a.label).join(', ') || 'None'] as [string, string]] : []),
          ...cart,
          ['Pictures', s.refs.filter((u) => u.id).length ? `${s.refs.filter((u) => u.id).length} picture(s)` : '']]} />
      </Section>
      {invite && (
        <Section title="Event" onEdit={() => goto('details')}>
          <Rows rows={[['Event type', ev.type], ...(isCoupleEvent(ev.type) ? [['Bride', ev.bride], ['Groom', ev.groom], ['Bride’s parents', ev.bp], ['Groom’s parents', ev.gp]] : [['Name', ev.main]]) as [string, string][],
            ['Date', niceDate(ev.date)], ['Time', ev.time], ['Venue', ev.venue], ['Wording', ev.wording], ['Colour notes', ev.colours], ['Music', ev.music], ['Needed by', niceDate(ev.need)]]} />
        </Section>
      )}
      {(answers.length > 0 || (!invite && ev.need)) && (
        <Section title="Product details" onEdit={() => goto('details')}>
          <Rows rows={[...answers, ...(!invite ? [['Needed by', niceDate(ev.need)] as [string, string]] : [])]} />
        </Section>
      )}

      <div className="mt-7 border border-line bg-white p-5">
        {draft.lines.map((l) => <p key={l.label} className="flex justify-between gap-4 text-[0.92rem] text-ink-soft"><span>{l.label}</span><span>{money(l.amount)}</span></p>)}
        {!custom && !!draft.discount && draft.original != null && (
          <p className="mt-2 flex justify-between gap-4 text-[0.9rem]" data-testid="review-saving"><span className="text-ink-soft">Normal price <s>{money(draft.original)}</s></span><span className="text-mocha">You save {money(draft.discount)}</span></p>
        )}
        <p className="mt-3 flex items-baseline justify-between gap-4 border-t border-line pt-3"><span>{custom ? 'Price' : 'Total to pay'}</span>
          <span className={cx('font-serif leading-none', custom ? 'text-[1.8rem]' : 'text-[2.6rem]')} data-testid="review-total">{custom ? 'Quotation Pending' : money(draft.total)}</span></p>
        {custom && <p className="mt-2 text-[0.86rem] text-ink-soft">Starting from {money(draft.total)} for what you chose. Your quotation will be on Track Order; you pay only after you approve it.</p>}
        <p className="mt-2 text-[0.84rem] text-ink-soft">Order number <strong className="font-medium text-ink">{draft.ref}</strong> (saved as a draft until you submit)</p>
      </div>

      <section className="mt-8" aria-labelledby="terms-title">
        <h2 id="terms-title" className="font-serif text-[1.5rem]">Terms & conditions</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9rem] text-ink-soft">
          {site.terms.map((t) => <li key={t.title}><strong className="font-medium text-ink">{t.title}:</strong> {t.text}</li>)}
          {site.termsImportant.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <Link to="/terms" target="_blank" className="mt-2 inline-block text-[0.9rem] underline underline-offset-4">Read the full Terms & Conditions</Link>
        <label className="mt-4 flex cursor-pointer items-start gap-3" data-error={error ? 'true' : undefined} tabIndex={-1}>
          <input type="checkbox" id="o-terms" checked={s.terms} onChange={(e) => setTerms(e.target.checked)} aria-invalid={!!error || undefined} className="mt-0.5 size-[22px] shrink-0 accent-[var(--color-ink)]" />
          <span>I have read and agree to the Terms & Conditions.</span>
        </label>
        {error && <p role="alert" className="mt-1.5 text-[0.86rem] text-[#a5552f]">{error}</p>}
      </section>

      {!custom && <PaymentBox amount={draft.total} orderRef={draft.ref} />}
    </>
  );
}
