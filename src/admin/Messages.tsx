// Message templates for Threads: edit the wording once, then copy it filled in from any order.
import { useState } from 'react';
import { Card, Loading, PageHead, TextArea, useApi, useSend } from './kit';
import type { Template } from '../order/templates';

const PLACEHOLDERS = '{firstName} {ref} {design} {package} {amount} {draftDue} {track} {revisionsLeft} {drive} {downloadBy} {quote} {quoteNote} {quoteValid} {stage}';
const GUEST_PLACEHOLDERS = '{hosts} (parents of the hosting family) {child} (daughter or son, in Malay) {mainName} {partnerName} {otherFamily} (the other family, left out if empty) {eventDate} (the date in Malay, e.g. Sabtu, 12 Disember 2026) {eventTime} {venue} {link} (Delivery → Invitation link)';

export default function Messages() {
  const { data, error, setData } = useApi<{ templates: Template[]; defaults: Template[] }>('/api/admin/templates');
  if (!data) return <><PageHead title="Message Templates" /><Loading error={error} /></>;
  return <Editor key={JSON.stringify(data.templates)} data={data} onSaved={setData} />;
}

function Editor({ data, onSaved }: { data: { templates: Template[]; defaults: Template[] }; onSaved: (d: { templates: Template[]; defaults: Template[] }) => void }) {
  const send = useSend();
  const [list, setList] = useState(data.templates);
  const dirty = list.some((t, i) => t.text !== data.templates[i].text);
  const save = async () => { const r = await send<typeof data>('/api/admin/templates', { templates: list.map(({ id, text }) => ({ id, text })) }, 'Templates saved ✓'); if (r) onSaved(r); };
  return (
    <>
      <PageHead title="Message Templates" sub="Optional: customers follow their order on Track Order. These are copied from each order page, filled in with the customer’s details. Paste them in Threads and send them yourself; nothing is sent automatically."
        actions={<button type="button" className="sm-btn sm-btn-primary" disabled={!dirty} onClick={save}>Save templates</button>} />
      <p className="mb-4 rounded-xl bg-ivory p-3 text-[0.82rem] text-ink-soft">Words in {'{braces}'} are filled in for you: {PLACEHOLDERS}.<br />Guest wording also has: {GUEST_PLACEHOLDERS}. Words in [square brackets] are for you to fill in on the order page before copying.</p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {list.map((t, i) => {
          const def = data.defaults.find((x) => x.id === t.id);
          return (
            <Card key={t.id} title={t.title} action={def && def.text !== t.text ? <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => setList(list.map((x, j) => (j === i ? { ...x, text: def.text } : x)))}>Use original</button> : undefined}>
              <TextArea label={<span className="sr-only">{t.title}</span>} value={t.text} onChange={(v) => setList(list.map((x, j) => (j === i ? { ...x, text: v } : x)))} rows={Math.min(24, Math.max(5, t.text.split('\n').length + 1))} />
            </Card>
          );
        })}
      </div>
    </>
  );
}
