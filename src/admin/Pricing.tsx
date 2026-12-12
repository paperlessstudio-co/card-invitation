// Prices: the standard price list used by every design without its own prices, add-ons and custom design prices.
import { useState } from 'react';
import { Card, Input, Loading, PageHead, Pill, rm, useApi, useSend } from './kit';
import type { AdminCatalogue } from './types';

export default function Pricing() {
  const { data, error, reload } = useApi<AdminCatalogue>('/api/admin/catalogue');
  if (!data) return <><PageHead title="Prices" /><Loading error={error} /></>;
  return <PricingForm key={data.version} data={data} reload={reload} />;
}

function PricingForm({ data, reload }: { data: AdminCatalogue; reload: () => void }) {
  const send = useSend();
  const p = data.pricing;
  const [pk, setPk] = useState<Record<string, string>>(Object.fromEntries(p.packages.map((x) => [x.id, String(x.price)])));
  const [ad, setAd] = useState<Record<string, string>>(Object.fromEntries(p.addons.map((x) => [x.id, String(x.price)])));
  const [cu, setCu] = useState<Record<string, string>>(Object.fromEntries(Object.entries(p.custom.packages).map(([k, v]) => [k, String(v)])));
  const [from, setFrom] = useState(String(p.custom.from));
  const [busy, setBusy] = useState(false);
  const own = data.designs.filter((d) => d.status !== 'archived' && d.price && Object.keys(d.price).length);
  const dirty = p.packages.some((x) => pk[x.id] !== String(x.price)) || p.addons.some((x) => ad[x.id] !== String(x.price))
    || Object.entries(p.custom.packages).some(([k, v]) => cu[k] !== String(v)) || from !== String(p.custom.from);
  const save = async () => {
    setBusy(true);
    const r = await send<{ ok: boolean; changes: string[] }>('/api/admin/pricing', { packages: pk, addons: ad, custom: cu, customFrom: from });
    setBusy(false);
    if (r) { reload(); }
  };
  const name = (id: string) => p.packages.find((x) => x.id === id)?.short ?? id;
  return (
    <>
      <PageHead title="Prices" sub="The standard price list. Designs set to “standard prices” use these; promotions are worked out on top of them and never change them."
        actions={<button type="button" className="sm-btn sm-btn-primary" disabled={!dirty || busy} onClick={save} data-testid="save-pricing">{busy ? 'Saving…' : 'Save prices'}</button>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Standard packages">
          <div className="grid gap-3">{p.packages.map((x) => <Input key={x.id} label={x.label} prefix="RM" inputMode="decimal" value={pk[x.id]} onChange={(v) => setPk({ ...pk, [x.id]: v })} />)}</div>
        </Card>
        <Card title="Add-ons">
          <div className="grid gap-3">{p.addons.map((x) => <Input key={x.id} label={x.label} prefix="+RM" inputMode="decimal" value={ad[x.id]} onChange={(v) => setAd({ ...ad, [x.id]: v })}
            help={x.packages?.length ? `Only with ${x.packages.map(name).join(' or ')}.` : 'Available on any package.'} />)}</div>
        </Card>
        <Card title="Custom design">
          <div className="grid gap-3">
            <Input label="“Starting from” price" prefix="RM" inputMode="decimal" value={from} onChange={setFrom} help="RSVP is not included in the starting price. The quotation decides the final price." />
            {Object.keys(p.custom.packages).map((k) => <Input key={k} label={`Starting price · ${name(k)}`} prefix="RM" inputMode="decimal" value={cu[k]} onChange={(v) => setCu({ ...cu, [k]: v })} />)}
          </div>
        </Card>
        <Card title="Designs with their own prices">
          {own.length ? (
            <ul className="grid gap-2 text-[0.9rem]">
              {own.map((d) => <li key={d.code} className="flex flex-wrap items-center gap-2"><Pill tone="dark">{d.code}</Pill><span>{d.name}</span><span className="text-ink-soft">{Object.entries(d.price!).map(([k, v]) => `${name(k) === k ? p.addons.find((a) => a.id === k)?.label ?? k : name(k)} ${rm(v)}`).join(' · ')}</span></li>)}
            </ul>
          ) : <p className="text-ink-soft">None. Every design uses the standard prices.</p>}
          <p className="mt-3 text-[0.8rem] text-ink-soft">Change these in Catalogue Management → the design → Prices.</p>
        </Card>
      </div>
      <p className="mt-4 text-[0.82rem] text-ink-soft">Saving asks you to confirm and lists every change first. Orders already placed always keep the price they were placed at.</p>
    </>
  );
}
