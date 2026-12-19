// Production card on a standard catalogue order whose design has a production template (no AI): the card text filled
// from the order form, its checks, a live preview of the design (card + video), every saved revision, the music,
// and the draft/final renders with Approve & send draft / Approve final. See cloudflare/production.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CardData, Flag, Size, TemplateInfo } from '../order/cardfill';
import { MALAY_DAYS, MALAY_MONTHS, templateFields } from '../order/cardfill';
import { ApiError, get } from '../order/api';
import { Card, CopyBtn, Input, Pill, Select, Tabs, TextArea, useApi, useSend, useToast, when } from './kit';
import { cx } from '../lib/util';

interface Job {
  id: string; rev: number; mode: 'draft' | 'final'; products: ('card' | 'video')[]; status: 'queued' | 'generating' | 'done' | 'failed';
  error: string | null; files: { product: string; id: string }[]; published_at: string | null; created_at: string; started_at: string | null; finished_at: string | null; link?: string;
}
interface Prod {
  template: null | (TemplateInfo & { code: string });
  reason?: string;
  rev: number; card: CardData; checks: Flag[]; fillFlags: Flag[];
  revisions: { rev: number; note: string | null; by: string; created_at: string }[];
  jobs: Job[]; music: { id: string; name: string; size: number; created_at: string } | null;
  renderer: { connected: boolean; repo: string | null }; canDraft: boolean; canFinal: boolean;
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const STATUS: Record<Job['status'], [string, 'warn' | 'good' | 'bad' | 'info']> = {
  queued: ['Waiting for the renderer', 'warn'], generating: ['Generating…', 'info'], done: ['Ready to review', 'good'], failed: ['Failed', 'bad'],
};

export function ProductionCard({ ref_, onOrderChanged }: { ref_: string; onOrderChanged: () => void }) {
  const { data, setData } = useApi<Prod>(`/api/admin/orders/${ref_}/production`);
  const send = useSend();
  const toast = useToast();
  const [card, setCard] = useState<CardData | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const music = useRef<HTMLInputElement>(null);
  useEffect(() => { if (data?.card) setCard(data.card); }, [data?.rev, data?.card]);

  // While a render runs, look again every 15 seconds.
  const running = data?.jobs?.some((j) => j.status === 'queued' || j.status === 'generating');
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => { get<Prod>(`/api/admin/orders/${ref_}/production`).then((p) => { setData(p); if (!p.jobs.some((j) => j.status === 'queued' || j.status === 'generating')) onOrderChanged(); }).catch(() => {}); }, 15000);
    return () => clearInterval(t);
  }, [running, ref_, setData, onOrderChanged]);

  if (!data || !data.template || !card) return null;
  const tpl = data.template;
  const dirty = JSON.stringify(card) !== JSON.stringify(data.card);
  const act = async (body: Record<string, unknown>, done: string, after = false) => {
    setBusy(String(body.action));
    const r = await send<Prod>(`/api/admin/orders/${ref_}/production`, body, done);
    setBusy('');
    if (r) { setData(r); setCard(r.card); if (after) onOrderChanged(); }
    return r;
  };
  const save = () => act({ action: 'save', card, note }, 'Saved as a new revision.').then((r) => { if (r) setNote(''); });
  const uploadMusic = async (file?: File) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { toast('Music files can be up to 15 MB.', 'bad'); return; }
    setBusy('music');
    try {
      const r = await fetch(`/api/admin/orders/${ref_}/music`, { method: 'POST', body: file, headers: { 'x-file-name': encodeURIComponent(file.name) } });
      const j = await r.json();
      if (!r.ok) throw new ApiError(j.error || 'Upload failed.', r.status);
      setData(j); toast('Music added.');
    } catch (e) { toast((e as Error).message, 'bad'); }
    setBusy('');
  };
  const set = <K extends keyof CardData>(k: K, v: CardData[K]) => setCard({ ...card, [k]: v });
  const flagged = new Set(data.checks.map((f) => f.field));
  const latestDraft = data.jobs.find((j) => j.mode === 'draft');
  const hasVideo = tpl.products.includes('video');
  const F = templateFields(tpl.code); // only the fields this design shows

  return (
    <Card title={<span>Card production <span className="font-sans text-[0.8rem] text-ink-soft">· {tpl.code} template · revision {data.rev}</span></span>} className="lg:col-span-1">
      <div data-testid="production">
        <p className="mb-3 text-[0.8rem] text-ink-soft">The card text is filled straight from the order form (no AI). Check it, change anything, then generate the draft. Nothing reaches the customer until you tap <b className="font-medium">Approve &amp; send draft</b>.</p>

        <Flags checks={data.checks} fill={data.fillFlags.filter((f) => f.level === 'check')} />

        <Preview code={tpl.code} card={card} video={hasVideo} cardSize={tpl.card} videoSize={tpl.video} />

        <details className="mt-4 rounded-xl border border-line p-3" open={data.checks.length > 0}>
          <summary className="cursor-pointer text-[0.9rem]">Edit the card text{dirty && <span className="ml-2 text-[0.78rem] text-[#765512]">· not saved</span>}</summary>
          <div className="mt-3 grid gap-3" data-testid="card-editor">
            <Two label="Names (the hosts’ child first)" warn={flagged.has('first')}>
              <Input label="Name 1" value={card.first.name} onChange={(v) => set('first', { ...card.first, name: v })} />
              {F.has('bin') ? <Input label="bin / binti" value={card.first.bin} onChange={(v) => set('first', { ...card.first, bin: v })} /> : <span />}
              <Input label="Name 2" value={card.second.name} onChange={(v) => set('second', { ...card.second, name: v })} />
              {F.has('bin') && <Input label="bin / binti" value={card.second.bin} onChange={(v) => set('second', { ...card.second, bin: v })} />}
            </Two>
            <Two label="Short names and monogram" warn={flagged.has('monogram')}>
              {F.has('short') && <Input label="Short name 1" value={card.short[0]} onChange={(v) => set('short', [v, card.short[1]])} />}
              {F.has('short') && <Input label="Short name 2" value={card.short[1]} onChange={(v) => set('short', [card.short[0], v])} />}
              {F.has('monogram') && <Input label="Monogram 1" value={card.monogram[0]} onChange={(v) => set('monogram', [v, card.monogram[1]])} />}
              {F.has('monogram') && <Input label="Monogram 2" value={card.monogram[1]} onChange={(v) => set('monogram', [card.monogram[0], v])} />}
            </Two>
            <Two label="Event" warn={flagged.has('event_label')}>
              {F.has('heading') && <Input label="Card heading" value={card.heading} onChange={(v) => set('heading', v)} />}
              {F.has('event_label') && <Input label="Event (video)" value={card.event_label} onChange={(v) => set('event_label', v)} />}
              {F.has('child') && <Input label={F.has('parents2') ? '“Name 1 ___ kepada”' : '“… ___ kami”'} value={card.child} onChange={(v) => set('child', v)} />}
            </Two>
            <Two label={F.has('parents2') ? 'Parents of Name 1 (video)' : 'Hosts (video invitation page)'} warn={flagged.has('hosts')}>
              <Input label={F.has('parents2') ? 'Father' : 'Host 1'} value={card.hosts[0]} onChange={(v) => set('hosts', [v, card.hosts[1]])} />
              <Input label={F.has('parents2') ? 'Mother' : 'Host 2'} value={card.hosts[1]} onChange={(v) => set('hosts', [card.hosts[0], v])} />
              {F.has('grandparents') && <Input label="Grandparent 1 (optional)" value={card.grandparents[0]} onChange={(v) => set('grandparents', [v, card.grandparents[1]])} />}
              {F.has('grandparents') && <Input label="Grandparent 2 (optional)" value={card.grandparents[1]} onChange={(v) => set('grandparents', [card.grandparents[0], v])} />}
            </Two>
            {F.has('parents2') && (
              <Two label="Parents of Name 2 (video, optional)">
                <Input label="Father" value={card.parents2[0]} onChange={(v) => set('parents2', [v, card.parents2[1]])} />
                <Input label="Mother" value={card.parents2[1]} onChange={(v) => set('parents2', [card.parents2[0], v])} />
              </Two>
            )}
            <Two label="Date" warn={flagged.has('day')}>
              <Select label="Day" value={card.day} onChange={(v) => set('day', v)} options={[['', '—'], ...MALAY_DAYS]} />
              <Input label="Date" inputMode="numeric" value={card.dd} onChange={(v) => set('dd', v)} />
              <Select label="Month" value={card.month} onChange={(v) => set('month', v)} options={[['', '—'], ...MALAY_MONTHS]} />
              <Input label="Year" inputMode="numeric" value={card.yyyy} onChange={(v) => set('yyyy', v)} />
            </Two>
            {F.has('times') && <Pairs label="Times" warn={flagged.has('times')} max={2} rows={card.times} names={['Label', 'Time']} blank={['Waktu Majlis', '']} onChange={(v) => set('times', v)} />}
            <div className={cx('grid gap-2', flagged.has('venue') && 'rounded-lg ring-1 ring-[#e0c58a] p-2')}>
              {F.has('venue') && <TextArea label="Venue (one line each, up to 4)" rows={3} value={card.venue.join('\n')} onChange={(v) => set('venue', v.split('\n').slice(0, 5))} />}
              {F.has('venue_short') && <Input label={F.has('venue') ? 'Short venue (video cover)' : 'Venue (one short line, e.g. hall and town)'} value={card.venue_short} onChange={(v) => set('venue_short', v)} />}
            </div>
            {F.has('contacts') && <Pairs label="Contacts (“Untuk sebarang pertanyaan”)" warn={flagged.has('contacts')} max={6} rows={card.contacts} names={['Name', 'Phone']} blank={['', '']} onChange={(v) => set('contacts', v)} />}
            {(F.has('map') || F.has('dress') || F.has('rsvp_by')) && (
              <Two label="More details (optional, left off the card when empty)">
                {F.has('map') && <Input label="Map link (Google Maps / Waze): QR code" value={card.map} onChange={(v) => set('map', v.trim())} placeholder="https://maps.app.goo.gl/…" />}
                {F.has('dress') && <Input label="Dress code (Kod pakaian)" value={card.dress} onChange={(v) => set('dress', v)} />}
                {F.has('rsvp_by') && <Input label="RSVP before (e.g. 31 Januari 2027)" value={card.rsvp_by} onChange={(v) => set('rsvp_by', v)} />}
              </Two>
            )}
            {hasVideo && F.has('omit_couple') && <label className="flex items-center gap-2 text-[0.86rem]"><input type="checkbox" checked={card.omit.includes('couple')} onChange={(e) => set('omit', e.target.checked ? ['couple'] : [])} /> Leave out the couple illustration scene (video)</label>}
            <Input label="What changed (optional, kept with the revision)" value={note} onChange={(v) => setNote(v)} placeholder="e.g. Customer asked: Majlis Bertandang" />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="sm-btn sm-btn-primary" disabled={!dirty || !!busy} onClick={save}>{busy === 'save' ? 'Saving…' : 'Save as new revision'}</button>
              <button type="button" className="sm-btn sm-btn-line" disabled={!dirty} onClick={() => setCard(data.card)}>Undo changes</button>
              <button type="button" className="sm-btn sm-btn-soft" disabled={!!busy} onClick={() => window.confirm('Fill the card again from the order form? Your edits stay in the earlier revisions.') && act({ action: 'refill' }, 'Filled again from the order form (new revision).')}>Fill again from the order</button>
            </div>
          </div>
        </details>

        {hasVideo && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[0.84rem]">
            <span>Music: {data.music ? <b className="font-medium">{data.music.name}</b> : <span className="text-ink-soft">the design’s own music</span>}</span>
            <input ref={music} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,.mp3,.m4a,.wav" className="sr-only" onChange={(e) => { uploadMusic(e.target.files?.[0]); e.target.value = ''; }} />
            <button type="button" className="sm-btn sm-btn-line sm-btn-sm" disabled={!!busy} onClick={() => music.current?.click()}>{busy === 'music' ? 'Uploading…' : data.music ? 'Change music' : 'Upload music'}</button>
          </div>
        )}

        <div className="mt-4 grid gap-2">
          {!data.renderer.connected && <p className="rounded-xl sm-tone-warn px-3 py-2 text-[0.8rem]">The renderer isn’t connected yet, so drafts wait in the queue. Connect it on the AI Studio page (one-time set-up).</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="sm-btn sm-btn-primary" data-testid="generate-draft" disabled={!!busy || dirty || !data.canDraft || !!running}
              title={!data.canDraft ? 'Approve the payment first' : dirty ? 'Save your changes first' : ''}
              onClick={() => act({ action: 'render', mode: 'draft' }, 'Draft queued.', true)}>{busy === 'render' ? 'Starting…' : latestDraft ? 'Generate a new draft' : 'Generate draft'}</button>
            {data.canFinal && <button type="button" className="sm-btn sm-btn-line" data-testid="generate-final" disabled={!!busy || !!running} onClick={() => act({ action: 'render', mode: 'final' }, 'Final queued (no watermark).', true)}>Generate final</button>}
          </div>
          {!data.canDraft && <p className="text-[0.78rem] text-ink-soft">Drafts can be made once the payment is approved.</p>}
          {dirty && <p className="text-[0.78rem] text-ink-soft">Save your changes before generating.</p>}
        </div>

        {data.jobs.length > 0 && (
          <ul className="mt-4 grid gap-2.5" data-testid="render-jobs">
            {data.jobs.slice(0, 6).map((j) => (
              <li key={j.id} className="rounded-xl border border-line p-3 text-[0.84rem]" data-job={j.id} data-status={j.status}>
                <div className="flex flex-wrap items-center gap-2">
                  <b className="font-medium">{j.mode === 'draft' ? 'Draft' : 'Final'}</b>
                  <span className="text-ink-soft">rev {j.rev} · {j.products.map((p) => (p === 'card' ? 'Card' : 'Video')).join(' + ')} · {when(j.created_at)}</span>
                  <Pill tone={j.published_at ? 'good' : STATUS[j.status][1]}>{j.published_at ? (j.mode === 'draft' ? 'Sent to customer' : 'Approved') : STATUS[j.status][0]}</Pill>
                </div>
                {j.error && <p className="mt-1 text-[0.8rem] text-[#8a3a1e]">{j.error}</p>}
                {j.files.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {j.files.map((f) => <a key={f.id} href={`/api/admin/files/${f.id}`} target="_blank" rel="noopener" className="sm-btn sm-btn-soft sm-btn-sm">Open {f.product === 'card' ? 'card' : 'video'}</a>)}
                  </div>
                )}
                {j.status === 'done' && !j.published_at && (
                  <button type="button" className="sm-btn sm-btn-primary mt-2" data-testid={j.mode === 'draft' ? 'approve-send-draft' : 'approve-final'} disabled={!!busy}
                    onClick={() => window.confirm(j.mode === 'draft' ? 'Approve this draft? It appears on the customer’s Track Order and the draft is recorded as sent. Send them the Threads message yourself (Messages).' : 'Approve these final files? They become the order’s final files (no watermark).')
                      && act({ action: 'publish', job: j.id }, j.mode === 'draft' ? 'Draft approved and shown on Track Order.' : 'Final files approved.', true)}>
                    {j.mode === 'draft' ? 'Approve & send draft' : 'Approve final'}</button>
                )}
                {(j.status === 'queued' || j.status === 'generating') && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button type="button" className="sm-btn sm-btn-line sm-btn-sm" disabled={!!busy} onClick={() => act({ action: 'cancel', job: j.id }, 'Cancelled.', true)}>Cancel</button>
                    {j.link && <details className="text-[0.76rem] text-ink-soft"><summary className="cursor-pointer">Run it on a computer</summary>
                      <p className="mt-1">On a computer with this project: <code>node production/render.mjs "&lt;link&gt;"</code> (valid 3 hours).</p><CopyBtn className="mt-1" label="Copy job link" text={j.link} /></details>}
                  </div>
                )}
                {j.status === 'failed' && <p className="mt-1 text-[0.78rem] text-ink-soft">Fix the problem and tap Generate again.</p>}
              </li>
            ))}
          </ul>
        )}

        <details className="mt-4 text-[0.82rem]">
          <summary className="cursor-pointer">Revisions ({data.revisions.length})</summary>
          <ul className="mt-2 grid gap-1.5">
            {data.revisions.map((r) => <li key={r.rev}><b className="font-medium">Rev {r.rev}</b> · {when(r.created_at)} · {r.by === 'system' ? 'filled from the order' : 'you'}{r.note ? ` · ${r.note}` : ''}</li>)}
          </ul>
          <p className="mt-2 text-[0.76rem] text-ink-soft">Every saved change is kept. A final uses the revision of the draft the customer approved.</p>
        </details>
      </div>
    </Card>
  );
}

function Flags({ checks, fill }: { checks: Flag[]; fill: Flag[] }) {
  if (!checks.length && !fill.length) return <p className="mb-3 rounded-xl sm-tone-good px-3 py-2 text-[0.82rem]">✓ Every field the template needs is filled.</p>;
  return (
    <ul className="mb-3 grid gap-1.5 text-[0.82rem]" data-testid="production-flags">
      {checks.map((f, i) => <li key={'c' + i} className={cx('rounded-lg px-3 py-1.5', f.level === 'missing' ? 'sm-tone-bad' : 'sm-tone-warn')}>{f.level === 'missing' ? 'Missing: ' : 'Check: '}{f.text}</li>)}
      {fill.map((f, i) => <li key={'f' + i} className="rounded-lg bg-ivory px-3 py-1.5 text-ink-soft">From the order form: {f.text}</li>)}
    </ul>
  );
}

function Two({ label, warn, children }: { label: string; warn?: boolean; children: React.ReactNode }) {
  return (
    <fieldset className={cx('grid gap-2', warn && 'rounded-lg p-2 ring-1 ring-[#e0c58a]')}>
      <legend className="mb-1 text-[0.82rem] text-ink-soft">{label}</legend>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </fieldset>
  );
}

function Pairs({ label, warn, max, rows, names, blank, onChange }: { label: string; warn?: boolean; max: number; rows: [string, string][]; names: [string, string]; blank: [string, string]; onChange: (v: [string, string][]) => void }) {
  const upd = (i: number, j: 0 | 1, v: string) => onChange(rows.map((r, k) => (k === i ? (j === 0 ? [v, r[1]] : [r[0], v]) : r)) as [string, string][]);
  return (
    <fieldset className={cx('grid gap-2', warn && 'rounded-lg p-2 ring-1 ring-[#e0c58a]')}>
      <legend className="mb-1 text-[0.82rem] text-ink-soft">{label}</legend>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <Input label={names[0]} value={r[0]} onChange={(v) => upd(i, 0, v)} />
          <Input label={names[1]} value={r[1]} onChange={(v) => upd(i, 1, v)} />
          <button type="button" className="sm-btn sm-btn-soft sm-btn-sm mb-1" aria-label={`Remove ${names[0]} ${i + 1}`} onClick={() => onChange(rows.filter((_, k) => k !== i))}>✕</button>
        </div>
      ))}
      {rows.length < max && <button type="button" className="sm-btn sm-btn-line sm-btn-sm justify-self-start" onClick={() => onChange([...rows, blank])}>+ Add</button>}
    </fieldset>
  );
}

/** Live preview: the real template in a frame, filled with the card text as typed (card and video). */
function Preview({ code, card, video, cardSize, videoSize }: { code: string; card: CardData; video: boolean; cardSize: Size; videoSize: Size }) {
  const [tab, setTab] = useState<'card' | 'video'>('card');
  const [hash, setHash] = useState('');
  useEffect(() => { const t = setTimeout(() => setHash(encodeURIComponent(b64(JSON.stringify({ card })))), 500); return () => clearTimeout(t); }, [card]);
  return (
    <div>
      {video && <Tabs value={tab} onChange={setTab} items={[['card', 'Card'], ['video', 'Video']]} />}
      <div className="mt-2 flex justify-center">
        {hash && (tab === 'card' ? <Frame key={'c' + hash} src={`/api/admin/studio-tpl/${code}/static#${hash}`} w={cardSize.w} h={cardSize.h} />
          : <VideoFrame key={'v' + hash} src={`/api/admin/studio-tpl/${code}/video#${hash}`} size={videoSize} />)}
      </div>
      <p className="mt-1 text-center text-[0.74rem] text-ink-soft">Preview of the real template. The draft gets a small DRAFT • paperlessstudio.co mark; the final has none.</p>
    </div>
  );
}

const SHOW_W = 270;
function Frame({ src, w, h, onLoad }: { src: string; w: number; h: number; onLoad?: (f: HTMLIFrameElement) => void }) {
  const s = SHOW_W / w;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-ivory" style={{ width: SHOW_W, height: h * s }}>
      <iframe title="Card preview" src={src} width={w} height={h} style={{ transform: `scale(${s})`, transformOrigin: '0 0', border: 0 }} tabIndex={-1}
        onLoad={(e) => onLoad?.(e.currentTarget)} sandbox="allow-scripts allow-same-origin" />
    </div>
  );
}

function VideoFrame({ src, size }: { src: string; size: Size }) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [state, setState] = useState<{ ready: boolean; playing: boolean; t: number; dur: number }>({ ready: false, playing: false, t: 0, dur: 0 });
  const raf = useRef(0);
  const win = () => frame.current?.contentWindow as (Window & { render?: (t: number) => void; READY?: Promise<unknown>; DURATION?: number }) | null;
  const onLoad = async (f: HTMLIFrameElement) => {
    frame.current = f;
    const w = win(); if (!w?.READY) return;
    await w.READY; w.render?.(9);
    setState({ ready: true, playing: false, t: 9, dur: w.DURATION ?? 0 });
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const play = () => {
    const w = win(); if (!w?.render) return;
    const start = performance.now() - state.t * 1000;
    const step = () => {
      const t = (performance.now() - start) / 1000;
      if (t >= state.dur) { setState((s) => ({ ...s, playing: false, t: 0 })); return; }
      w.render!(t); setState((s) => ({ ...s, t }));
      raf.current = requestAnimationFrame(step);
    };
    setState((s) => ({ ...s, playing: true }));
    raf.current = requestAnimationFrame(step);
  };
  const pause = () => { cancelAnimationFrame(raf.current); setState((s) => ({ ...s, playing: false })); };
  const seek = (t: number) => { pause(); win()?.render?.(t); setState((s) => ({ ...s, t })); };
  const mmss = useMemo(() => (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`, []);
  return (
    <div className="grid justify-items-center gap-2">
      <Frame src={src} w={size.w} h={size.h} onLoad={onLoad} />
      {state.ready && (
        <div className="flex w-[270px] items-center gap-2 text-[0.78rem]">
          <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={state.playing ? pause : play}>{state.playing ? 'Pause' : 'Play'}</button>
          <input type="range" min={0} max={state.dur} step={0.1} value={state.t} onChange={(e) => seek(+e.target.value)} className="flex-1" aria-label="Video position" />
          <span className="tabular-nums text-ink-soft">{mmss(state.t)}</span>
        </div>
      )}
      <p className="text-[0.72rem] text-ink-soft">No sound in the preview.</p>
    </div>
  );
}
