import { fmtDate, naira, ORDER_STATUSES } from "@/lib/format";

export const ORDER_COLS = "id,order_number,user_id,customer_name,phone,email,address,state,city,instructions,status,payment_method,payment_status,subtotal,discount,delivery_fee,total,discount_code,courier,tracking_note,created_at";

export function OrderDetails({ o }: { o: any }) {
  const step = ORDER_STATUSES.indexOf(o.status);
  return (
    <div className="space-y-5">
      <p className="text-sm text-stone-500">Placed {fmtDate(o.created_at)}</p>
      {o.status === "cancelled" ? <p className="rounded-lg bg-red-50 p-3 text-red-800">This order was cancelled.</p> : (
        <ol className="flex flex-wrap gap-2 text-xs capitalize">{ORDER_STATUSES.slice(0, -1).map((s, i) => <li key={s} className={`rounded-full px-3 py-1 ${i <= step ? "bg-sage-700 text-white" : "bg-gold-100"}`}>{s}</li>)}</ol>
      )}
      <div className="card">
        <ul className="space-y-2">{o.order_items.map((i: any) => <li key={i.id} className="flex justify-between gap-3"><span>{i.quantity} × {i.product_name} {[i.size, i.color].filter(Boolean).join(" / ")}</span><span>{naira(i.unit_price * i.quantity)}</span></li>)}</ul>
        <div className="mt-4 border-t border-gold-200 pt-3 text-sm">
          {Number(o.discount) > 0 && <p>Discount: −{naira(o.discount)}</p>}
          <p>Delivery: {Number(o.delivery_fee) > 0 ? naira(o.delivery_fee) : "to be confirmed"}</p>
          <p className="text-lg font-semibold">Total: {naira(o.total)}</p>
          <p>Payment: {o.payment_method === "cod" ? "Cash on delivery" : "Paystack"} ({o.payment_status})</p>
        </div>
      </div>
      <div className="card text-sm">
        <p className="font-medium">{o.customer_name} · {o.phone}</p><p>{o.address}, {o.city}, {o.state}</p>
        {o.instructions && <p>Note: {o.instructions}</p>}
        {(o.courier || o.tracking_note) && <p className="mt-2">Delivery update: {[o.courier, o.tracking_note].filter(Boolean).join(": ")}</p>}
      </div>
    </div>
  );
}
