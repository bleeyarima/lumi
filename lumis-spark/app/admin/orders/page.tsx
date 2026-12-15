import Link from "next/link";
import { fmtDate, naira, ORDER_STATUSES } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { db } = await requireAdmin();
  const { status } = await searchParams;
  let q = db.from("orders").select("id,order_number,customer_name,phone,total,status,payment_status,payment_method,created_at").order("created_at", { ascending: false }).limit(200);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <h1 className="h1">Orders</h1>
      <div className="flex flex-wrap gap-2 text-sm"><Link href="/admin/orders" className="underline">All</Link>{ORDER_STATUSES.map((s) => <Link key={s} href={`/admin/orders?status=${s}`} className="capitalize underline">{s}</Link>)}</div>
      <ul className="space-y-2">{data?.map((o) => (
        <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="card flex flex-wrap justify-between gap-2"><span className="font-medium">{o.order_number}</span><span>{o.customer_name} · {o.phone}</span><span>{naira(o.total)}</span><span className="capitalize">{o.status} · {o.payment_method} {o.payment_status}</span><span className="text-sm">{fmtDate(o.created_at)}</span></Link></li>
      ))}</ul>
      {!data?.length && <p>No orders.</p>}
    </>
  );
}
