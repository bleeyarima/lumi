import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db } = await requireAdmin();
  const { q } = await searchParams;
  let query = db.from("profiles").select("id,full_name,email,phone").order("created_at", { ascending: false }).limit(200);
  if (q) query = query.ilike("email", `%${q}%`);
  const { data } = await query;
  return (
    <>
      <h1 className="h1">Registered customers</h1>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search by email" className="input" /><button className="btn-outline">Search</button></form>
      <ul className="space-y-2">{data?.map((c) => <li key={c.id}><Link href={`/admin/customers/${c.id}`} className="card flex flex-wrap justify-between gap-2"><span>{c.full_name || "No name"}</span><span>{c.email}</span><span>{c.phone}</span></Link></li>)}</ul>
    </>
  );
}
