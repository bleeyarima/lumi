import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCustomer } from "@/app/actions/admin";
import { ActionForm, Field } from "@/components/ActionForm";
import { fmtDate, naira } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const [{ data: c }, orders] = await Promise.all([
    db.from("profiles").select("*").eq("id", id).maybeSingle(),
    db.from("orders").select("id,order_number,total,status,created_at").eq("user_id", id).order("created_at", { ascending: false }),
  ]);
  if (!c) notFound();
  return (
    <>
      <h1 className="h1">{c.full_name || c.email}</h1>
      <ActionForm action={updateCustomer} submit="Save" className="card max-w-md space-y-4">
        <input type="hidden" name="id" value={c.id} /><p>{c.email}</p>
        <Field label="Name" name="full_name" defaultValue={c.full_name} /><Field label="Phone" name="phone" defaultValue={c.phone} required={false} />
      </ActionForm>
      <h2 className="h2">Orders</h2>
      <ul className="space-y-2">{orders.data?.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="card flex justify-between gap-2"><span>{o.order_number}</span><span>{fmtDate(o.created_at)}</span><span>{o.status}</span><span>{naira(o.total)}</span></Link></li>)}</ul>
    </>
  );
}
