// My Checklist: the studio's daily to-do list (server: cloudflare/checklist.ts).
// Confirming a payment adds "Draft" for that order; ticking Draft adds "Finalize"; ticking Finalize adds "Deliver
// Google Drive link to customer". Anything not ticked comes back every day until it is ticked. Own tasks too.
// On a delivered order's "save files by" day (7 days after delivery) "Delete files from Google Drive" comes by itself;
// ticking it marks the order's delivery "Files removed".
import { useState, type FormEvent } from 'react';
import { cx } from '../lib/util';
import { threadsUrl } from '../order/shared';
import { Card, CopyBtn, Empty, Loading, PageHead, day, todayMyt, useApi, useSend } from './kit';

type Kind = 'draft' | 'finalize' | 'deliver' | 'files' | 'own';
export interface Task {
  id: number; kind: Kind; ref: string | null; title: string; note: string; due: string; doneAt: string | null; doneOn: string | null;
  order: { name: string; design: string; threads: string; progress: string; deadline: string; drive: string } | null;
}
interface Data { today: string; open: Task[]; later: Task[]; done: Task[] }
type Go = (v: any, extra?: Record<string, string>) => void;

const STEP_NO: Record<Kind, number> = { draft: 1, finalize: 2, deliver: 3, files: 0, own: 0 };
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400_000);
const addDay = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** Loads the checklist and gives the actions (tick, untick, add, delete, move). */
function useChecklist() {
  const api = useApi<Data>('/api/admin/checklist');
  const send = useSend();
  const [busy, setBusy] = useState<number | 'add' | null>(null);
  const act = async (id: number, action: string, extra: Record<string, unknown> = {}, done?: string) => {
    setBusy(id);
    const r = await send<Data>(`/api/admin/checklist/${id}`, { action, ...extra }, done);
    setBusy(null);
    if (r) api.setData(r);
  };
  const add = async (title: string, due: string) => {
    setBusy('add');
    const r = await send<Data>('/api/admin/checklist', { title, due }, due > todayMyt() ? `Added for ${day(due)}.` : 'Added to today ✓');
    setBusy(null);
    if (r) api.setData(r);
    return !!r;
  };
  return { ...api, act, add, busy };
}

/** The checklist card on the dashboard (today only). */
export function ChecklistCard({ go }: { go: Go }) {
  const c = useChecklist();
  const doneToday = c.data?.done.filter((t) => t.doneOn === c.data?.today) ?? [];
  return (
    <Card className="mb-5" title={<>My checklist{!!c.data?.open.length && <span className="ml-2 align-middle sm-pill sm-tone-dark">{c.data.open.length}</span>}</>}
      action={<button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => go('checklist')}>See all</button>}>
      {!c.data ? <Loading error={c.error} /> : <Body c={c} data={c.data} doneToday={doneToday} go={go} />}
    </Card>
  );
}

/** The full page: today, coming up and done in the last 30 days. */
export default function Checklist({ go }: { go: Go }) {
  const c = useChecklist();
  if (!c.data) return <><PageHead title="My Checklist" /><Loading error={c.error} /></>;
  const d = c.data;
  const doneToday = d.done.filter((t) => t.doneOn === d.today);
  const earlier = d.done.filter((t) => t.doneOn !== d.today);
  return (
    <>
      <PageHead title="My Checklist" sub="After you confirm a payment, the order’s Draft comes here by itself. Tick it and Finalize comes next, then Deliver. Anything not ticked moves to the next day until you tick it." />
      <Card title={<>Today{!!d.open.length && <span className="ml-2 align-middle sm-pill sm-tone-dark">{d.open.length}</span>}</>}>
        <Body c={c} data={d} doneToday={doneToday} go={go} />
      </Card>
      {d.later.length > 0 && (
        <Card className="mt-5" title="Coming up">
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">{d.later.map((t) => <Item key={t.id} t={t} c={c} today={d.today} go={go} />)}</ul>
        </Card>
      )}
      <Card className="mt-5" title="Done · last 30 days">
        {earlier.length ? (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">{earlier.map((t) => <Item key={t.id} t={t} c={c} today={d.today} go={go} />)}</ul>
        ) : <Empty>Ticked tasks from earlier days show here.</Empty>}
      </Card>
    </>
  );
}

function Body({ c, data, doneToday, go }: { c: ReturnType<typeof useChecklist>; data: Data; doneToday: Task[]; go: Go }) {
  return (
    <div data-testid="checklist">
      <AddTask c={c} today={data.today} />
      {data.open.length ? (
        <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2" data-testid="checklist-open">{data.open.map((t) => <Item key={t.id} t={t} c={c} today={data.today} go={go} />)}</ul>
      ) : <p className="mt-3 rounded-xl border border-dashed border-line px-4 py-6 text-center text-[0.92rem] text-ink-soft">All done for today ✿</p>}
      {doneToday.length > 0 && (
        <>
          <h3 className="mb-1.5 mt-4 text-[0.74rem] uppercase tracking-[0.12em] text-ink-soft">Done today · {doneToday.length}</h3>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2" data-testid="checklist-done">{doneToday.map((t) => <Item key={t.id} t={t} c={c} today={data.today} go={go} />)}</ul>
        </>
      )}
    </div>
  );
}

function AddTask({ c, today }: { c: ReturnType<typeof useChecklist>; today: string }) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) return;
    if (await c.add(title.trim(), due || today)) { setTitle(''); setDue(''); }
  };
  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <label className="sr-only" htmlFor="task-title">New task</label>
      <input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task for myself…" className="sm-input" maxLength={200} data-testid="task-input" />
      <span className="flex items-center gap-2">
        <label htmlFor="task-day" className="shrink-0 text-[0.8rem] text-ink-soft">For</label>
        <input id="task-day" type="date" value={due || today} min={today} onChange={(e) => setDue(e.target.value)} className="sm-input !w-auto" />
      </span>
      <button type="submit" className="sm-btn sm-btn-primary" disabled={c.busy === 'add' || title.trim().length < 2} data-testid="task-add">Add</button>
    </form>
  );
}

function Item({ t, c, today, go }: { t: Task; c: ReturnType<typeof useChecklist>; today: string; go: Go }) {
  const done = !!t.doneAt;
  const late = !done ? daysBetween(t.due, today) : 0;
  const step = STEP_NO[t.kind];
  const busy = c.busy === t.id;
  return (
    <li className={cx('flex min-w-0 items-start gap-3 rounded-xl border p-3', done ? 'border-line bg-[#faf7f2]' : late > 0 ? 'border-[#e5c9a8] bg-[#fdf8f1]' : 'border-line bg-white')} data-task={t.kind} data-ref={t.ref ?? ''}>
      <button type="button" role="checkbox" aria-checked={done} disabled={busy}
        aria-label={`${done ? 'Untick' : 'Tick'}: ${t.title}${t.ref ? ' ' + t.ref : ''}`}
        onClick={() => c.act(t.id, done ? 'undo' : 'done', {}, done ? 'Unticked.' : t.kind === 'draft' ? 'Draft done ✓ Finalize is next.' : t.kind === 'finalize' ? 'Finalized ✓ Deliver is next.' : t.kind === 'files' ? 'Files deleted ✓ Order marked “Files removed”.' : 'Done ✓')}
        className={cx('mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border-2 text-[0.95rem] transition-colors disabled:opacity-50', done ? 'border-[#5f7d4f] bg-[#5f7d4f] text-white' : 'border-taupe bg-white hover:border-ink')}>
        {done ? '✓' : ''}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cx('flex flex-wrap items-center gap-x-2 gap-y-1', done && 'text-ink-soft line-through decoration-1')}>
          <span className="font-medium">{t.title}</span>
          {t.ref && <button type="button" onClick={() => go('orders', { order: t.ref! })} className="text-[0.88rem] underline decoration-line underline-offset-4 hover:decoration-ink">{t.ref}</button>}
          {step > 0 && <span className="sm-pill sm-tone-plain !no-underline">Step {step} of 3</span>}
          {t.kind === 'files' && <span className="sm-pill sm-tone-plain !no-underline">Day 7 · files</span>}
        </p>
        {t.order && <p className="mt-0.5 text-[0.84rem] text-ink-soft">{t.order.name}{t.order.design ? ` · ${t.order.design}` : ''}{t.order.deadline ? ` · needed by ${day(t.order.deadline)}` : ''}</p>}
        {t.kind === 'files' && !done && <p className="mt-0.5 text-[0.84rem] text-ink-soft">The customer’s 7 days to save the files {late > 0 ? 'ended' : 'end'} {day(t.due)}. Delete them in Google Drive, then tick.</p>}
        {t.note && <p className="mt-0.5 text-[0.84rem] text-ink-soft">{t.note}</p>}
        {!done && late > 0 && <p className="mt-1 text-[0.8rem] font-medium text-[#8a5a1e]">Carried over from {day(t.due)} · {late} day{late === 1 ? '' : 's'}</p>}
        {!done && late < 0 && <p className="mt-1 text-[0.8rem] text-ink-soft">For {day(t.due)}</p>}
        {done && t.doneOn && t.doneOn !== today && <p className="mt-0.5 text-[0.8rem] text-ink-soft">Done {day(t.doneOn)}</p>}
        {!done && (t.kind === 'deliver' || t.kind === 'files' || t.kind === 'own') && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {t.kind === 'deliver' && t.order?.drive && <CopyBtn text={t.order.drive} label="Copy Drive link" />}
            {t.kind === 'deliver' && !t.order?.drive && t.ref && <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => go('orders', { order: t.ref! })}>Add Drive link in the order</button>}
            {t.kind === 'files' && t.order?.drive && <a href={t.order.drive} target="_blank" rel="noopener noreferrer" className="sm-btn sm-btn-line sm-btn-sm">Open Drive folder ↗</a>}
            {t.kind === 'deliver' && t.order?.threads && <a href={threadsUrl(t.order.threads)} target="_blank" rel="noopener noreferrer" className="sm-btn sm-btn-soft sm-btn-sm">Threads ↗</a>}
            {t.kind === 'own' && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" disabled={busy} onClick={() => c.act(t.id, 'move', { due: addDay(late > 0 ? today : t.due, 1) }, 'Moved to the next day.')}>Next day →</button>}
            {t.kind === 'own' && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm text-[#8a3a1e]" disabled={busy} onClick={() => { if (window.confirm(`Delete “${t.title}”?`)) c.act(t.id, 'delete', {}, 'Deleted.'); }}>Delete</button>}
          </div>
        )}
      </div>
    </li>
  );
}
