import Link from "next/link";
import { PRODUCT_SELECT, stockOf, tidy } from "@/lib/data";
import { naira } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db } = await requireAdmin();
  const { q } = await searchParams;
  let query = db.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }).limit(200);
  if (q) query = query.ilike("name", `%${q}%`);
  const { data } = await query;
  return (
    <>
      <div className="flex justify-between"><h1 className="h1">Products</h1><Link href="/admin/products/new" className="btn">Add product</Link></div>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search by name" className="input" /><button className="btn-outline">Search</button></form>
      <ul className="space-y-2">{tidy(data).map((p) => (
        <li key={p.id}><Link href={`/admin/products/${p.id}`} className="card flex flex-wrap justify-between gap-2"><span className="font-medium">{p.name}</span><span>{naira(p.price)}</span><span>Stock {stockOf(p)}</span><span>{p.is_published ? "Visible" : "Hidden"}{p.is_featured ? " · Featured" : ""}</span></Link></li>
      ))}</ul>
    </>
  );
}
