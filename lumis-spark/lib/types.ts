export type Settings = {
  business_name: string; owner_name: string | null; tagline: string | null; description: string | null;
  address: string | null; phone: string | null; email: string | null; instagram: string | null;
  whatsapp_number: string | null; hours: string | null; announcement: string | null; map_query: string | null;
  delivery_fee: number; delivery_note: string | null; cod_enabled: boolean; paystack_enabled: boolean;
};
export type Variant = { id: string; size: string | null; color: string | null; inventory: { quantity: number; low_stock_threshold: number } | null };
export type Product = {
  id: string; name: string; slug: string; description: string; price: number; compare_at_price: number | null;
  is_published: boolean; is_featured: boolean; category_id: string; created_at: string;
  categories: { name: string; slug: string; section: "fashion" | "kitchen" };
  product_images: { id: string; url: string; alt: string | null; position: number; storage_path: string | null }[];
  product_variants: Variant[];
};
export type Banner = { id: string; placement: string; title: string | null; subtitle: string | null; image_url: string | null; link: string | null; is_active: boolean; sort_order: number; storage_path: string | null };
export type Quote = {
  lines: { variant_id: string; product_id: string; name: string; size: string | null; color: string | null; unit_price: number; quantity: number }[];
  errors: string[]; subtotal: number; discount: number; discount_code: string | null; delivery_fee: number; total: number;
};
