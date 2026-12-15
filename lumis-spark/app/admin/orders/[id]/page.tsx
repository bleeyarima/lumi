import { notFound } from "next/navigation";
import { updateOrder } from "@/app/actions/admin";
import { ActionForm, Field } from "@/components/ActionForm";
import { OrderDetails } from "@/components/OrderDetails";
import { ORDER_STATUSES, whatsappLink } from "@/lib/format";
import { requireAdmin, serviceClient } from "@/lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  // Internal notes are hidden from all browser-level roles, so read with the service client after the admin check.
  const { data: o } = await serviceClient().from("orders").select("*, order_items(*), payments(reference,status,amount)").eq("id", (await params).id).maybeSingle();
  if (!o) notFound();
  const phone = o.phone.replace(/\D/g, "").replace(/^0/, "234");
  return (
    <>
      <h1 className="h1">{o.order_number}</h1>
      <p><a className="underline" href={whatsappLink(phone, `Hello ${o.customer_name}, this is Lumi's Spark about order ${o.order_number}.`)} target="_blank" rel="noreferrer">Message customer on WhatsApp</a> · {o.email}</p>
      <div className="grid gap-6 md:grid-cols-2">
        <OrderDetails o={o} />
        <div>
          <ActionForm action={updateOrder} submit="Update order" className="card space-y-4">
            <input type="hidden" name="id" value={o.id} />
            <label className="block text-sm font-medium">Order status<select name="status" defaultValue={o.status} className="input mt-1">{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="block text-sm font-medium">Payment<select name="payment_status" defaultValue={o.payment_status} className="input mt-1"><option>unpaid</option><option>paid</option><option>refunded</option></select></label>
            <Field label="Courier / rider" name="courier" required={false} defaultValue={o.courier} />
            <Field label="Delivery update (customer sees this)" name="tracking_note" required={false} defaultValue={o.tracking_note} />
            <label className="block text-sm font-medium">Private note<textarea name="admin_note" defaultValue={o.admin_note ?? ""} className="input mt-1" /></label>
            <p className="text-xs text-stone-500">Cancelling returns stock and cannot be undone. Refunds are made in your Paystack dashboard.</p>
          </ActionForm>
          {o.payments?.map((p: any) => <p key={p.reference} className="mt-2 break-all text-xs">{p.reference}: {p.status}</p>)}
        </div>
      </div>
    </>
  );
}
