import { createClient } from "@/lib/supabase/server";
import { PRODUCT_SELECT, tidy } from "@/lib/data";
import { ProductCard } from "./ProductCard";

export type StoreParams = { q?: string; category?: string; size?: string; color?: string; max?: string; sort?: string };

export async function StorePage({ section, title, intro, params }: { section: "fashion" | "kitchen"; title: string; intro: string; params: StoreParams }) {
  const db = await createClient();
  const { data: cats } = await db.from("categories").select("name,slug").eq("section", section).order("sort_order");
  const { data: options } = await db.from("product_variants").select("size,color,products!inner(is_published,categories!inner(section))")
    .eq("products.is_published", true).eq("products.categories.section", section);
  const unique = (k: "size" | "color") => [...new Set((options ?? []).map((o: any) => o[k]).filter(Boolean))].sort() as string[];

  const variantFilter = params.size || params.color;
  let q = db.from("products").select(variantFilter ? `${PRODUCT_SELECT}, f:product_variants!inner(size,color)` : PRODUCT_SELECT)
    .eq("is_published", true).eq("categories.section", section);
  if (params.q) q = q.ilike("name", `%${params.q.slice(0, 80).replace(/[%_\\]/g, "\\$&")}%`);
  if (params.category) q = q.eq("categories.slug", params.category);
  if (params.size) q = q.eq("f.size", params.size);
  if (params.color) q = q.eq("f.color", params.color);
  if (params.max && Number(params.max) > 0) q = q.lte("price", Number(params.max));
  q = params.sort === "low" ? q.order("price") : params.sort === "high" ? q.order("price", { ascending: false })
    : params.sort === "featured" ? q.order("is_featured", { ascending: false }).order("created_at", { ascending: false })
    : q.order("created_at", { ascending: false });
  const { data } = await q.limit(96);
  const products = tidy(data);

  const select = (name: keyof StoreParams, label: string, opts: [string, string][]) => (
    <select name={name} defaultValue={params[name] ?? ""} className="input" aria-label={label}>
      <option value="">{label}</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );

  return (
    <div className="wrap py-10">
      <h1 className="h1">{title}</h1>
      <p className="mt-2 max-w-xl text-stone-600">{intro}</p>
      <form className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-7">
        <input name="q" defaultValue={params.q} placeholder="Search products" className="input col-span-2" aria-label="Search products" />
        {select("category", "All categories", (cats ?? []).map((c) => [c.slug, c.name]))}
        {unique("size").length > 0 && select("size", "Any size", unique("size").map((s) => [s, s]))}
        {unique("color").length > 0 && select("color", "Any colour", unique("color").map((s) => [s, s]))}
        {select("sort", "Newest", [["featured", "Featured"], ["low", "Price: low to high"], ["high", "Price: high to low"]])}
        <input name="max" type="number" min="0" defaultValue={params.max} placeholder="Max ₦" className="input" aria-label="Maximum price" />
        <button className="btn">Apply</button>
      </form>
      {products.length ? <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <p className="mt-12 text-center text-stone-500">No products match yet. Try clearing the filters or message us on WhatsApp.</p>}
    </div>
  );
}
