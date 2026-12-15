import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { retryPayment } from "@/app/actions/shop";
import { ORDER_COLS, OrderDetails } from "@/components/OrderDetails";
import { getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { serviceClient } from "@/lib/supabase/server";

export const metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" as const };

// The unguessable token in the link is what grants access, so guests can view their order.
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; payment?: string }> }) {
  const [{ id }, { t, payment }] = [await params, await searchParams];
  const uuid = /^[0-9a-f-]{36}$/i;
  if (!uuid.test(id) || !t || !uuid.test(t)) notFound();
  const { data: o } = await serviceClient().from("orders").select(`${ORDER_COLS}, order_items(*)`).eq("id", id).eq("tracking_token", t).maybeSingle();
  if (!o) notFound();
  const order = o as any;
  const s = await getSettings();
  const unpaidOnline = order.payment_method === "paystack" && order.payment_status === "unpaid" && order.status === "pending";
  return (
    <div className="wrap max-w-2xl py-10">
      <h1 className="h1">{order.status === "cancelled" ? "Order" : unpaidOnline ? "Payment needed" : "Thank you for your order"}</h1>
      <p className="mt-1 font-medium">{order.order_number}</p>
      <p className="mb-5 text-sm">Keep this order number. You can follow it any time under “Track order”.</p>
      {payment === "failed" && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-800">Payment was not completed. You can try again.</p>}
      <OrderDetails o={order} />
      <div className="mt-6 flex flex-wrap gap-3">
        {unpaidOnline && <form action={retryPayment}><input type="hidden" name="id" value={id} /><input type="hidden" name="token" value={t} /><button className="btn">Pay now</button></form>}
        {s.whatsapp_number && <a className="btn-outline" target="_blank" rel="noreferrer" href={whatsappLink(s.whatsapp_number, `Hello, I have a question about order ${order.order_number}.`)}><MessageCircle className="h-4 w-4" /> Ask about this order</a>}
      </div>
    </div>
  );
}
