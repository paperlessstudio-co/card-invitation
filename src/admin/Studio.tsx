// AI Studio (owner, 2026-12-19): the production board for STANDARD catalogue orders only, by workflow stage, from
// "waiting for generation" to "ready to deliver". Custom orders are never shown here (they are made by hand, see
// Custom Orders). Each card opens the order's workspace (customer, payment, design, files, revisions, delivery).
//
// Drafts are generated from each design's production template, filled from the order form by rules (no AI; see
// cloudflare/production.ts). Designs without a template are made by hand and uploaded under Files → + Draft, as
// before. The renderer (GitHub Actions) is connected once here; until then jobs wait in the queue and say so.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TEMPLATES } from '../order/cardfill';
import { Empty, Input, Loading, PageHead, Pill, Stat, day, todayMyt, useApi, useSend } from './kit';
import type { OrderRow } from './types';

const LANES: { id: string; title: string; hint: string; stages: string[] }[] = [
  { id: 'waiting', title: 'Waiting for a draft', hint: 'Payment approved. Designs with a template: open the order → Card production → Generate draft. Others: make the draft and upload it under Files → + Draft.', stages: ['Payment Approved'] },
  { id: 'generating', title: 'Generating now', hint: 'Drafts being made from the template (waiting for the renderer, or rendering).', stages: ['Generating Draft'] },
  { id: 'review', title: 'Drafts waiting for your review', hint: 'Check the draft, then Approve & send draft (generated) or Mark draft sent (uploaded by hand).', stages: ['Draft Ready'] },
  { id: 'revision', title: 'Revisions to make', hint: 'The customer asked for changes. Paste the new draft link (or upload the file), then Send updated draft.', stages: ['Revision Requested'] },
  { id: 'customer', title: 'With the customer', hint: 'Waiting for the customer’s reply (3 days; no reply = approved).', stages: ['Draft Sent to Customer', 'Revised Draft Sent'] },
  { id: 'final', title: 'Final files waiting', hint: 'The customer approved. Generate final (no watermark) and Approve final, or upload the final files under Files → + Final.', stages: ['Customer Approved Draft'] },
  { id: 'deliver', title: 'Ready to deliver', hint: 'Final files are in. Add the Google Drive link and deliver (Delivery Management).', stages: ['Final Files Generated', 'Google Drive Link Added'] },
];

export default function Studio() {
  const [, setParams] = useSearchParams();
  const { data, error } = useApi<{ orders: OrderRow[] }>('/api/admin/orders');
  const head = <PageHead title="AI Studio" sub="Production board for standard catalogue orders. Custom orders are made by hand and are never here (see Custom Orders)." />;
  if (!data) return <>{head}<Loading error={error} /></>;
  const std = data.orders.filter((o) => o.type === 'catalogue' && o.progress !== 'Cancelled');
  const today = todayMyt();
  const due = (o: OrderRow) => o.draft_due || o.deadline || o.need_by;
  const lane = (id: string) => { const l = LANES.find((x) => x.id === id)!; return std.filter((o) => l.stages.includes(o.stage)).sort((a, b) => (due(a) || '9').localeCompare(due(b) || '9')); };
  return (
    <>
      {head}
      <Engine />
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Waiting for a draft" value={lane('waiting').length} tone={lane('waiting').length ? 'warn' : undefined} />
        <Stat label="Drafts to review" value={lane('review').length} />
        <Stat label="Revisions to make" value={lane('revision').length} tone={lane('revision').length ? 'warn' : undefined} />
        <Stat label="Finals waiting" value={lane('final').length} />
      </div>
      <div className="grid gap-6" data-testid="studio-board">
        {LANES.map((l) => {
          const list = lane(l.id);
          return (
            <section key={l.id} data-lane={l.id}>
              <h2 className="font-serif text-[1.35rem]">{l.title} <span className="text-ink-soft">({list.length})</span></h2>
              <p className="mb-2 text-[0.82rem] text-ink-soft">{l.hint}</p>
              {list.length ? (
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((o) => {
                    const d = due(o), late = d && d < today;
                    return (
                      <li key={o.ref}>
                        <button type="button" onClick={() => setParams({ view: 'orders', order: o.ref })} className="sm-card grid h-full w-full gap-1 p-3.5 text-left transition hover:border-taupe">
                          <span className="flex flex-wrap items-center gap-1.5"><span className="font-medium tracking-wide">{o.ref}</span>{o.express && <Pill tone="bad">⚡ Express</Pill>}<Pill tone="plain">{o.stage}</Pill></span>
                          <span className="truncate">{o.name}</span>
                          <span className="truncate text-[0.84rem] text-ink-soft">{o.design_code} {o.design_name}{o.colour ? ` · ${o.colour}` : ''}</span>
                          <span className="text-[0.84rem] text-ink-soft">{o.package}{o.addons.length ? ` + ${o.addons.join(', ')}` : ''}</span>
                          <span className="flex flex-wrap items-center gap-1.5 text-[0.78rem]">
                            {d && <span className={late ? 'text-[#8a3a1e]' : 'text-ink-soft'}>{late ? 'Overdue · ' : 'Due '}{day(d)}</span>}
                            <span className="text-ink-soft">· {o.drafts} draft{o.drafts === 1 ? '' : 's'} · {o.finals} final</span>
                            {o.revisions_used > 0 && <span className="text-ink-soft">· {o.revisions_used} revision{o.revisions_used === 1 ? '' : 's'}</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : <Empty>Nothing here.</Empty>}
            </section>
          );
        })}
      </div>
    </>
  );
}

/** Which designs can be generated, and the renderer connection (one-time set-up). */
function Engine() {
  const { data, setData } = useApi<{ connected: boolean; repo: string | null }>('/api/admin/renderer');
  const send = useSend();
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const codes = Object.keys(TEMPLATES);
  const save = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    const r = await send<{ connected: boolean; repo: string | null }>('/api/admin/renderer', body, done);
    setBusy(false);
    if (r) { setData(r); setToken(''); }
  };
  return (
    <div className={`mb-5 rounded-2xl border p-4 text-[0.9rem] ${data?.connected ? 'border-line bg-paper' : 'border-[#e2c98f] bg-[#fbf3e2] text-[#5f4510]'}`} data-testid="engine-status">
      <p><b className="font-medium">Drafts from design templates (no AI):</b> {codes.join(', ')}. The card text is filled from the order form and you check it before anything is made. Other designs: make the draft by hand and upload it on the order.</p>
      {data && (data.connected
        ? <p className="mt-2">Renderer connected: <b className="font-medium">{data.repo}</b>. <button type="button" className="underline underline-offset-4" disabled={busy} onClick={() => window.confirm('Disconnect the renderer? Drafts will wait in the queue until it is connected again.') && save({ disconnect: true }, 'Renderer disconnected.')}>Disconnect</button></p>
        : (
          <details className="mt-2">
            <summary className="cursor-pointer"><b className="font-medium">The renderer isn’t connected yet</b>: generated drafts wait in the queue. Connect it (one-time set-up)</summary>
            <p className="mt-2 text-[0.84rem]">Follow docs/AI-STUDIO-PLAN.md → “Connect the renderer”: a private GitHub repository with the render workflow, and a fine-grained token that may start it (Actions: read and write, only that repository).</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Input label="Repository (owner/name)" value={repo} onChange={setRepo} placeholder="paperlessstudio-co/studio-renderer" />
              <Input label="Token" type="password" value={token} onChange={setToken} placeholder="github_pat_…" />
              <button type="button" className="sm-btn sm-btn-primary" disabled={busy || !repo || !token} onClick={() => save({ repo, token }, 'Renderer connected.')}>{busy ? 'Checking…' : 'Connect'}</button>
            </div>
          </details>
        ))}
    </div>
  );
}
