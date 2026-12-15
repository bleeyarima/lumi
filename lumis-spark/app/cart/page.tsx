"use client";
import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { naira } from "@/lib/format";

export default function CartPage() {
  const { items, ready, subtotal, setQty, remove } = useCart();
  if (!ready) return <p className="wrap py-20 text-center">Loading your cart…</p>;
  if (!items.length) return (
    <div className="wrap py-20 text-center"><h1 className="h1">Your cart is empty</h1><Link href="/fashion" className="btn mt-6">Start shopping</Link></div>
  );
  return (
    <div className="wrap max-w-3xl py-10">
      <h1 className="h1">Your cart</h1>
      <ul className="mt-6 space-y-3">{items.map((i) => (
        <li key={i.variant_id} className="card flex gap-4">
          <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-gold-100">{i.image && <Image src={i.image} alt="" fill sizes="80px" className="object-cover" />}</div>
          <div className="min-w-0 flex-1">
            <Link href={`/product/${i.slug}`} className="font-medium">{i.name}</Link>
            <p className="text-sm text-stone-500">{i.option}</p>
            <p>{naira(i.price)}</p>
            <div className="mt-2 flex items-center gap-3">
              <input type="number" min={1} max={50} value={i.quantity} onChange={(e) => setQty(i.variant_id, Number(e.target.value))} className="input w-20" aria-label={`Quantity of ${i.name}`} />
              <button onClick={() => remove(i.variant_id)} aria-label={`Remove ${i.name}`} className="p-2"><Trash2 className="h-5 w-5" /></button>
              <span className="ml-auto font-semibold">{naira(i.price * i.quantity)}</span>
            </div>
          </div>
        </li>
      ))}</ul>
      <p className="mt-6 flex justify-between text-xl font-semibold"><span>Subtotal</span><span>{naira(subtotal)}</span></p>
      <p className="text-sm text-stone-500">Delivery and discounts are calculated at checkout.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/checkout" className="btn">Proceed to checkout</Link><Link href="/fashion" className="btn-outline">Continue shopping</Link></div>
    </div>
  );
}
