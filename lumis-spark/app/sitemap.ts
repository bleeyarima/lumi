import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await createClient();
  const { data } = await db.from("products").select("slug,updated_at").eq("is_published", true).limit(5000);
  const base = siteUrl();
  return [
    ...["", "/fashion", "/kitchen", "/about", "/contact"].map((p) => ({ url: base + p })),
    ...(data ?? []).map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.updated_at })),
  ];
}
