"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getQuote, placeOrder, type State } from "@/app/actions/shop";
import { ActionForm, Field } from "@/components/ActionForm";
import { useCart } from "@/components/CartProvider";
import { naira, STATES } from "@/lib/format";
import type { Quote } from "@/lib/types";

type Address = { id: string; label: string; full_name: string; phone: string; address: string; city: string; state: string };

export function CheckoutForm({ email, addresses, methods, note }: { email: string; addresses: Address[]; methods: string[][]; note: string | null }) {
  const { items, ready, clear } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState("");
  const [placed, setPlaced] = useState(false);
  const [saved, setSaved] = useState<Address | undefined>(addresses[0]);

  useEffect(() => {
    if (ready && items.length) getQuote(items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })), applied).then(setQuote).catch(() => setQuote(null));
  }, [items, ready, applied]);

  // Empty the cart only once the server has accepted the order.
  async function submit(s: State, f: FormData) {
    const result = await placeOrder(s, f);
    if (result.redirect) { setPlaced(true); clear(); } // keep the form mounted until the browser leaves
    return result;
  }

  if (!ready) return <p className="wrap py-20 text-center">Loading…</p>;
  if (!items.length && !placed) return <div className="wrap py-20 text-center"><h1 className="h1">Your cart is empty</h1><Link href="/" className="btn mt-6">Back to shop</Link></div>;

  return (
    <div className="wrap grid gap-8 py-10 md:grid-cols-[3fr_2fr]">
      <div>
        <h1 className="h1">Checkout</h1>
        {!email && <p className="mt-2 text-sm">Checking out as a guest. <Link className="underline" href="/login?next=/checkout">Sign in</Link> to see your order history.</p>}
        {addresses.length > 0 && (
          <label className="mt-4 block text-sm font-medium">Saved address
            <select className="input mt-1" onChange={(e) => setSaved(addresses.find((a) => a.id === e.target.value))}>
              {addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.address}</option>)}<option value="">New address</option>
            </select>
          </label>
        )}
        {methods.length === 0 ? <p className="card mt-4">Online ordering is paused. Please order through WhatsApp.</p> : (
          <ActionForm key={saved?.id ?? "new"} action={submit} submit="Place order" className="mt-4 space-y-4">
            <input type="hidden" name="items" value={JSON.stringify(items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })))} />
            <input type="hidden" name="discount_code" value={quote?.discount_code ?? ""} />
            <Field label="Full name" name="customer_name" autoComplete="name" defaultValue={saved?.full_name} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone number" name="phone" type="tel" autoComplete="tel" defaultValue={saved?.phone} />
              <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={email} />
            </div>
            <Field label="Delivery address" name="address" autoComplete="street-address" defaultValue={saved?.address} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">State<select name="state" required defaultValue={saved?.state ?? ""} className="input mt-1"><option value="">Choose state</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <Field label="City / town" name="city" defaultValue={saved?.city} />
            </div>
            <label className="block text-sm font-medium">Delivery instructions (optional)<textarea name="instructions" maxLength={500} className="input mt-1" /></label>
            <fieldset className="space-y-2"><legend className="text-sm font-medium">Payment method</legend>
              {methods.map(([v, t], i) => <label key={v} className="card flex items-center gap-3 py-3"><input type="radio" name="payment_method" value={v} defaultChecked={i === 0} />{t}</label>)}
            </fieldset>
          </ActionForm>
        )}
      </div>
      <aside className="card self-start">
        <h2 className="h2">Order summary</h2>
        {!quote ? <p className="mt-4">Calculating…</p> : (
          <>
            <ul className="mt-4 space-y-2 text-sm">{quote.lines.map((l) => <li key={l.variant_id} className="flex justify-between gap-3"><span>{l.quantity} × {l.name} {[l.size, l.color].filter(Boolean).join(" / ")}</span><span>{naira(l.unit_price * l.quantity)}</span></li>)}</ul>
            <div className="mt-4 flex gap-2"><input className="input" placeholder="Discount code" aria-label="Discount code" value={code} onChange={(e) => setCode(e.target.value)} /><button type="button" className="btn-outline" onClick={() => setApplied(code)}>Apply</button></div>
            {quote.errors.map((e) => <p key={e} role="alert" className="mt-2 text-sm text-red-700">{e}</p>)}
            <dl className="mt-4 space-y-1 border-t border-gold-200 pt-4 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{naira(quote.subtotal ?? 0)}</dd></div>
              {quote.discount > 0 && <div className="flex justify-between text-sage-800"><dt>Discount</dt><dd>−{naira(quote.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery</dt><dd>{quote.delivery_fee > 0 ? naira(quote.delivery_fee) : "To be confirmed"}</dd></div>
              <div className="flex justify-between text-lg font-semibold"><dt>Total</dt><dd>{naira(quote.total)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-stone-500">{note}</p>
          </>
        )}
      </aside>
    </div>
  );
}
