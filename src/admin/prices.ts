// Price previews inside the Studio Manager, worked out from the admin's own copy of prices and promotions
// (the same rules as the website: see deal() in src/data/catalogue.ts).
import { applyPromo, promoCovers, type Design, type Promotion } from '../data/catalogue';
import type { AdminPromotion, Pricing } from './types';

export const running = (p: AdminPromotion) => p.state === 'active';

/** Normal and payable price of one package for a design, with the promotions that apply right now. */
export function adminDeal(d: Design, id: string, pricing: Pricing, promos: AdminPromotion[], only?: Promotion[]) {
  if (d.disabledPackages?.includes(id)) return null;
  const regular = d.price?.[id] ?? pricing.packages.find((p) => p.id === id)?.price;
  if (regular == null) return null;
  const live = (only ?? promos.filter(running)).filter((p) => promoCovers(p, d, id));
  let price = regular; const applied: Promotion[] = [];
  let best: Promotion | null = null;
  for (const p of live.filter((x) => !x.stackable)) { const v = applyPromo(p, regular); if (v < price) { price = v; best = p; } }
  if (best) applied.push(best);
  for (const p of live.filter((x) => x.stackable)) { const v = applyPromo(p, price); if (v < price) { price = v; applied.push(p); } }
  return { regular, price, applied };
}

export const describeDiscount = (p: Pick<Promotion, 'type' | 'value'>) =>
  p.type === 'price' ? `Fixed price RM${p.value}` : p.type === 'percent' ? `${p.value}% off` : `RM${p.value} off`;
