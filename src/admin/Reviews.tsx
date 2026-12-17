// Reviews: customers write them on Track Order after delivery; nothing reaches the website until you publish it.
// You can also add a review yourself (e.g. a kind message a customer sent on Threads, with their permission).
import { useState } from 'react';
import { Card, Empty, Input, Loading, PageHead, Pill, Select, TextArea, day, useApi, useSend } from './kit';

interface Review { id: number; ref: string | null; name: string; rating: number; text: string; design_code: string | null; status: 'pending' | 'published' | 'hidden'; source: 'customer' | 'studio'; created_at: string; customer: string | null }

const Stars = ({ n }: { n: number }) => <span aria-label={`${n} out of 5 stars`} className="text-[#b08d57]">{'★'.repeat(n)}<span className="text-[#e6dccf]">{'★'.repeat(5 - n)}</span></span>;
const STATUS: Record<Review['status'], [string, 'warn' | 'good' | 'plain']> = { pending: ['Waiting for you', 'warn'], published: ['On the website', 'good'], hidden: ['Hidden', 'plain'] };

export default function Reviews({ go }: { go: (v: any, extra?: Record<string, string>) => void }) {
  const { data, error, setData } = useApi<{ reviews: Review[] }>('/api/admin/reviews');
  const send = useSend();
  const [adding, setAdding] = useState(false);
  const head = <PageHead title="Reviews" sub="Customers write a review on Track Order after delivery. It only appears on your website (home page) after you publish it." actions={<button type="button" className="sm-btn sm-btn-primary" onClick={() => setAdding((a) => !a)}>{adding ? 'Close' : 'Add a review'}</button>} />;
  if (!data) return <>{head}<Loading error={error} /></>;
  const act = async (id: number, action: string, done: string, extra: Record<string, unknown> = {}) => {
    const r = await send<{ reviews: Review[] }>(`/api/admin/reviews/${id}`, { action, ...extra }, done);
    if (r) setData(r);
    return !!r;
  };
  const pending = data.reviews.filter((r) => r.status === 'pending');
  const rest = data.reviews.filter((r) => r.status !== 'pending');
  return (
    <>
      {head}
      {adding && <AddReview onSaved={(r) => { setData(r); setAdding(false); }} />}
      <Card title={<>Waiting for you{pending.length > 0 && <span className="ml-2 align-middle sm-pill sm-tone-dark">{pending.length}</span>}</>}>
        {pending.length ? <ul className="grid gap-3" data-testid="reviews-pending">{pending.map((r) => <Item key={r.id} r={r} act={act} go={go} />)}</ul> : <Empty>No new reviews. They appear here when a customer writes one on Track Order.</Empty>}
      </Card>
      <Card title="Published and hidden" className="mt-4">
        {rest.length ? <ul className="grid gap-3" data-testid="reviews-done">{rest.map((r) => <Item key={r.id} r={r} act={act} go={go} />)}</ul> : <Empty>None yet.</Empty>}
      </Card>
      <p className="mt-3 text-[0.8rem] text-ink-soft">Tip: after delivering, the “Thank you + guest message” template asks the customer for a review on Track Order.</p>
    </>
  );
}

function Item({ r, act, go }: { r: Review; act: (id: number, action: string, done: string, extra?: Record<string, unknown>) => Promise<boolean>; go: (v: any, extra?: Record<string, string>) => void }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: r.name, text: r.text, rating: String(r.rating), design: r.design_code ?? '' });
  const [tone, label] = [STATUS[r.status][1], STATUS[r.status][0]];
  return (
    <li className="rounded-xl border border-line p-3" data-testid="review-item">
      <p className="flex flex-wrap items-center gap-2 text-[0.92rem]"><Stars n={r.rating} /> <b className="font-medium">{r.name}</b> <Pill tone={tone}>{label}</Pill>
        {r.design_code && <Pill tone="plain">{r.design_code}</Pill>}
        <span className="text-[0.78rem] text-ink-soft">{day(r.created_at)} · {r.source === 'studio' ? 'added by you' : <>from <button type="button" className="underline underline-offset-2" onClick={() => go('orders', { order: r.ref! })}>{r.ref}</button>{r.customer ? ` (${r.customer})` : ''}</>}</span></p>
      {edit ? (
        <div className="mt-2 grid gap-2">
          <div className="grid grid-cols-2 gap-2"><Input label="Name shown" value={f.name} onChange={(v) => setF({ ...f, name: v })} /><Select label="Stars" value={f.rating} onChange={(v) => setF({ ...f, rating: v })} options={['5', '4', '3', '2', '1']} /></div>
          <TextArea label="Review (fix typos only)" value={f.text} onChange={(v) => setF({ ...f, text: v })} rows={3} />
          <Input label="Design code (optional)" value={f.design} onChange={(v) => setF({ ...f, design: v.toUpperCase() })} placeholder="e.g. W06" />
          <div className="flex gap-2"><button type="button" className="sm-btn sm-btn-primary sm-btn-sm" onClick={() => act(r.id, 'edit', 'Review saved.', { ...f, rating: Number(f.rating) }).then((ok) => ok && setEdit(false))}>Save</button><button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setEdit(false)}>Cancel</button></div>
        </div>
      ) : <p className="mt-1.5 whitespace-pre-line text-[0.94rem]">“{r.text}”</p>}
      {!edit && (
        <p className="mt-2 flex flex-wrap gap-2">
          {r.status !== 'published' && <button type="button" className="sm-btn sm-btn-primary sm-btn-sm" onClick={() => act(r.id, 'publish', 'Published on your website.')}>Publish</button>}
          {r.status !== 'hidden' && <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => act(r.id, 'hide', 'Hidden from the website.')}>Hide</button>}
          <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setEdit(true)}>Edit</button>
          <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => window.confirm('Delete this review for good?') && act(r.id, 'delete', 'Review deleted.')}>Delete</button>
        </p>
      )}
    </li>
  );
}

function AddReview({ onSaved }: { onSaved: (r: { reviews: Review[] }) => void }) {
  const send = useSend();
  const [f, setF] = useState({ name: '', rating: '5', text: '', design: '' });
  return (
    <Card title="Add a review" className="mb-4">
      <p className="mb-3 text-[0.84rem] text-ink-soft">For kind words a customer sent you on Threads. Only add it if they’re happy for it to be shown.</p>
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3"><Input label="Name shown" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="e.g. Aina & Hakim" /><Select label="Stars" value={f.rating} onChange={(v) => setF({ ...f, rating: v })} options={['5', '4', '3', '2', '1']} /></div>
        <TextArea label="Review" value={f.text} onChange={(v) => setF({ ...f, text: v })} rows={3} />
        <Input label="Design code (optional)" value={f.design} onChange={(v) => setF({ ...f, design: v.toUpperCase() })} placeholder="e.g. W06" />
        <button type="button" className="sm-btn sm-btn-primary" onClick={async () => { const r = await send<{ reviews: Review[] }>('/api/admin/reviews', { ...f, rating: Number(f.rating) }, 'Review added and published.'); if (r) onSaved(r); }}>Add and publish</button>
      </div>
    </Card>
  );
}
