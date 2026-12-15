import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { fmtDate, naira } from "@/lib/format";

export default async function Overview() {
  const { db } = await requireAdmin();
  const [{ data: s }, recent] = await Promise.all([
    db.rpc("dashboard_stats"),
    db.from("orders").select("id,order_number,customer_name,total,status,created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const max = Math.max(1, ...(s?.daily ?? []).map((d: any) => Number(d.total)));
  return (
    <>
      <h1 className="h1">Overview</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Total paid sales", naira(s?.sales ?? 0)], ["Orders", s?.orders], ["Customers", s?.customers], ["Products", s?.products]].map(([k, v]) => (
          <div key={k} className="card"><p className="text-sm text-stone-500">{k}</p><p className="mt-1 text-2xl font-semibold">{v}</p></div>
        ))}
      </div>
      <section className="card"><h2 className="font-display text-xl">Paid sales, last 14 days</h2>
        <div className="mt-4 flex h-40 items-end gap-1">{(s?.daily ?? []).map((d: any) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end text-center" title={`${d.day}: ${naira(d.total)}`}>
            <div className="rounded-t bg-gold-500" style={{ height: `${(Number(d.total) / max) * 100}%` }} /><span className="text-[10px]">{d.day.slice(8)}</span>
          </div>
        ))}</div>
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card"><h2 className="font-display text-xl">Low stock</h2>
          {s?.low_stock?.length ? <ul className="mt-2 space-y-1 text-sm">{s.low_stock.map((l: any, i: number) => <li key={i}><Link className="underline" href={`/admin/products/${l.id}`}>{l.name}</Link> {[l.size, l.color].filter(Boolean).join(" / ")}: <b>{l.quantity}</b></li>)}</ul> : <p className="mt-2 text-sm">Nothing is running low.</p>}
        </section>
        <section className="card"><h2 className="font-display text-xl">Recent orders</h2>
          <ul className="mt-2 space-y-2 text-sm">{recent.data?.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="underline">{o.order_number}</Link> · {o.customer_name} · {naira(o.total)} · {o.status} · {fmtDate(o.created_at)}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
