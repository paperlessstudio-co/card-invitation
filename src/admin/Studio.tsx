// AI Studio (owner, 2026-12-19): the production board for STANDARD catalogue orders only, by workflow stage, from
// "waiting for generation" to "ready to deliver". Custom orders are never shown here (they are made by hand, see
// Custom Orders). Each card opens the order's workspace (customer, payment, design, files, revisions, delivery).
//
// The automatic draft generator is not connected yet: until it is, this board shows the honest state and drafts are
// made as before and uploaded under the order's Files → + Draft. Nothing here pretends to generate anything.
import { useSearchParams } from 'react-router-dom';
import { Empty, Loading, PageHead, Pill, Stat, day, todayMyt, useApi } from './kit';
import type { OrderRow } from './types';

const LANES: { id: string; title: string; hint: string; stages: string[] }[] = [
  { id: 'waiting', title: 'Waiting for generation', hint: 'Payment approved. Make the first draft and upload it under Files → + Draft.', stages: ['Payment Approved'] },
  { id: 'generating', title: 'Generating now', hint: 'Drafts being generated.', stages: ['AI Generating Invitation'] },
  { id: 'review', title: 'Drafts waiting for your review', hint: 'Check the draft, then Draft, approval & revisions → Mark draft sent.', stages: ['Draft Ready'] },
  { id: 'revision', title: 'Revisions to make', hint: 'The customer asked for changes. Upload the revised draft, then Sent an updated draft.', stages: ['Revision Requested'] },
  { id: 'customer', title: 'With the customer', hint: 'Waiting for the customer’s reply (24 hours).', stages: ['Draft Sent to Customer', 'Revised Draft Sent'] },
  { id: 'final', title: 'Final files waiting', hint: 'The customer approved. Prepare the final files without watermark and upload them under Files → + Final.', stages: ['Customer Approved Draft'] },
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
      <div className="mb-5 rounded-2xl border border-[#e2c98f] bg-[#fbf3e2] p-4 text-[0.9rem] text-[#5f4510]" data-testid="engine-status">
        <p><b className="font-medium">Automatic draft generation is not connected yet.</b> It needs a production template for each catalogue design and a rendering service; the setup plan and costs are in <code>docs/AI-STUDIO-PLAN.md</code>. Until then this board tracks every standard order through production, and drafts and final files are uploaded on each order (Files → + Draft / + Final).</p>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Waiting for a draft" value={lane('waiting').length} tone={lane('waiting').length ? 'warn' : undefined} />
        <Stat label="Drafts to review" value={lane('review').length} />
        <Stat label="Revisions to make" value={lane('revision').length} tone={lane('revision').length ? 'warn' : undefined} />
        <Stat label="Finals waiting" value={lane('final').length} />
      </div>
      <div className="grid gap-6" data-testid="studio-board">
        {LANES.filter((l) => l.id !== 'generating').map((l) => {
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
