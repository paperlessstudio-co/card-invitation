import type { Design, PackageDef, AddonDef, CustomPricing, Promotion } from '../data/catalogue';
import type { Collection } from '../data/collections';
import type { BundleValue } from '../data/packages';
import type { Bundle, BundleStatus, Division, LibraryDesign, LibraryPrivate, Product, ProductField, ProductPrivate, ProductStatus } from '../data/products';

export interface Pricing { packages: PackageDef[]; addons: AddonDef[]; custom: CustomPricing }
export type AdminDesign = Design & { _created: string; _updated: string; _published: string | null };
export type PromoState = 'active' | 'scheduled' | 'inactive' | 'expired' | 'archived';
export interface AdminPromotion extends Promotion { enabled: boolean; archived: boolean; state: PromoState; createdAt: string; updatedAt: string }
export interface AdminCatalogue { categories: Collection[]; designs: AdminDesign[]; pricing: Pricing; promotions: AdminPromotion[]; version: string; now: string; codes: string[] }

export interface OrderRow {
  ref: string; type: 'catalogue' | 'custom'; submitted_at: string; updated_at: string; name: string; phone: string; email: string; threads: string;
  design_code: string | null; design_name: string | null; colour: string | null; package: string; addons: string[]; total: number | null; estimate: number | null;
  original_total: number | null; discount: number; promotions: { id: string; name: string; saved: number }[];
  quote_amount: number | null; quote_status: string | null; payment_status: string; progress: string; is_new: boolean; need_by: string; deadline: string | null; draft_due: string | null;
  request_status: string | null; draft_sent_at: string | null; approval_status: string | null; revisions_used: number; final_approved_at: string | null;
  delivery: Delivery; event_type: string; event_date: string; event_names: string; paid: number; express?: boolean;
  /** Studio workflow stage (STANDARD_STAGES / CUSTOM_STAGES), draft and final file counts, and who recorded the order. */
  stage: string; drafts: number; finals: number; source?: string;
}
export interface Delivery { links?: Record<string, string>; status?: string; deliveredOn?: string; downloadBy?: string; reminderOn?: string }
export interface OrderDetail {
  order: Omit<OrderRow, 'event_type' | 'event_date' | 'event_names'> & {
    package_id: string; price_lines: { label: string; amount: number }[]; notes: string; quote_note: string | null; quote_valid_until: string | null;
    receipt_no: string | null; receipt_at: string | null; stage_manual: boolean;
    cart: { bundle: { slug: string; name: string; price: number } | null; style?: { code: string; name: string; colour: string; invitation: boolean } | null } | null; details: Record<string, string>;
    event: Record<string, string>; custom: { desc: string; theme: string; palette: string } | null; revisions: { at: string; text: string; by?: string }[]; included_revisions: number;
  };
  items: OrderItem[];
  files: { id: string; kind: string; name: string; mime: string; size: number; created_at: string }[];
  events: { at: string; actor: string; kind: string; value?: string | null; message: string }[];
  payments: { id: number; kind: 'payment' | 'refund'; amount: number; received_on: string; method: string; note: string; created_at: string }[];
  customer: { name: string; email: string; threads: string; notes: string } | null;
}
/** One product of an order (order_items), with its own production stage. */
export interface OrderItem {
  id: number; pos: number; in_bundle: boolean; product: string; name: string; design_code: string | null; design_name: string | null; option_label: string | null;
  bundle: string | null; price: number; regular: number; fulfilment: string; stage: string; note: string | null; link: string | null;
}
export interface Notice { kind: string; tone: 'urgent' | 'warn' | 'info'; text: string; ref?: string; at: string }

/* ---------------- products & Design Library (expansion) ---------------- */
export interface AdminProduct extends Product {
  _private: ProductPrivate;
  /** What it still needs before it can be Available ([] = ready), and the status customers see. */
  problems: string[]; shown: ProductStatus;
  /** Published / all (not archived) designs in the Design Library; invitation products: published designs in their category. */
  published: number; designs: number; invitationDesigns: number;
}
export type AdminLibraryDesign = LibraryDesign & { _private: LibraryPrivate; _created: string; _updated: string; _published: string | null };
export interface AdminProducts {
  live: boolean; now: string; divisions: Division[]; products: AdminProduct[]; designs: AdminLibraryDesign[];
  categories: { slug: string; code: string; name: string; status?: string }[]; codes: string[]; fields: ProductField[];
}

/* ---------------- All-in-One packages (expansion Phase 4) ---------------- */
export interface AdminBundle extends Bundle {
  /** What it still needs before it can be Available ([] = ready), and the status customers see. */
  problems: string[]; shown: BundleStatus;
  /** Worth of the items bought separately at today's prices, and the saving (null when it can't be shown). */
  worth: BundleValue;
}
export interface AdminBundles { bundles: AdminBundle[]; invitationParts: { id: string; label: string }[]; now: string }
