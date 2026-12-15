import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Banner, Product, Settings } from "./types";

export const PRODUCT_SELECT =
  "*, categories!inner(name,slug,section), product_images(id,url,alt,position,storage_path), product_variants(id,size,color,inventory(quantity,low_stock_threshold))";

export const getSettings = cache(async (): Promise<Settings> => {
  const db = await createClient();
  const { data, error } = await db.from("site_settings").select("*").eq("id", 1).single();
  if (error) throw new Error("Could not load site settings. Check Supabase configuration and migrations.");
  return data as Settings;
});

export const tidy = (rows: unknown): Product[] =>
  ((rows ?? []) as Product[]).map((p) => ({ ...p, product_images: [...p.product_images].sort((a, b) => a.position - b.position) }));

export async function listProducts(opts: { featured?: boolean; onSale?: boolean; limit?: number } = {}) {
  const db = await createClient();
  let q = db.from("products").select(PRODUCT_SELECT).eq("is_published", true).order("created_at", { ascending: false });
  if (opts.featured) q = q.eq("is_featured", true);
  if (opts.onSale) q = q.not("compare_at_price", "is", null);
  const { data } = await q.limit(opts.limit ?? 8);
  return tidy(data);
}

export async function bestSellers() {
  const db = await createClient();
  const { data: ids } = await db.rpc("best_sellers", { p_limit: 4 });
  const list = (ids ?? []) as string[];
  if (!list.length) return [];
  const { data } = await db.from("products").select(PRODUCT_SELECT).in("id", list).eq("is_published", true);
  return tidy(data).sort((a, b) => list.indexOf(a.id) - list.indexOf(b.id));
}

export async function getProduct(slug: string) {
  const db = await createClient();
  const { data } = await db.from("products").select(PRODUCT_SELECT).eq("slug", slug).eq("is_published", true).maybeSingle();
  return data ? tidy([data])[0] : null;
}

export async function getBanners() {
  const db = await createClient();
  const { data } = await db.from("banners").select("*").eq("is_active", true).order("sort_order");
  return (data ?? []) as Banner[];
}

export const stockOf = (p: Product) => p.product_variants.reduce((n, v) => n + (v.inventory?.quantity ?? 0), 0);
