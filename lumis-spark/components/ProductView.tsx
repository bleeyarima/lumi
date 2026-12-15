"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useCart } from "./CartProvider";
import { naira, whatsappLink } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductView({ p, whatsapp, url }: { p: Product; whatsapp: string | null; url: string }) {
  const { add, ready } = useCart();
  const router = useRouter();
  const variants = p.product_variants;
  const first = variants.find((v) => (v.inventory?.quantity ?? 0) > 0) ?? variants[0];
  const [variantId, setVariantId] = useState(first?.id);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [added, setAdded] = useState(false);
  const variant = variants.find((v) => v.id === variantId);
  const stock = variant?.inventory?.quantity ?? 0;
  const label = (v: typeof variant) => [v?.size, v?.color].filter(Boolean).join(" / ");
  const hasOptions = variants.some((v) => label(v));

  function addToCart() {
    if (!variant) return;
    add({ variant_id: variant.id, quantity: Math.min(qty, stock), name: p.name, price: Number(p.price), slug: p.slug, image: p.product_images[0]?.url ?? null, option: label(variant) });
    setAdded(true);
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gold-100">
          {p.product_images[img] && <Image src={p.product_images[img].url} alt={p.product_images[img].alt || p.name} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />}
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {p.product_images.length > 1 && p.product_images.map((i, n) => (
            <button key={i.id} onClick={() => setImg(n)} aria-label={`Image ${n + 1}`} className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${n === img ? "border-gold-500" : "border-transparent"}`}>
              <Image src={i.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm uppercase tracking-wide text-stone-500">{p.categories.name}</p>
        <h1 className="h1 mt-1">{p.name}</h1>
        <p className="mt-3 text-2xl font-semibold">{naira(p.price)} {p.compare_at_price && <s className="ml-2 text-base font-normal text-stone-400">{naira(p.compare_at_price)}</s>}</p>
        <p className={`mt-2 text-sm font-medium ${stock ? "text-sage-800" : "text-red-700"}`}>{stock === 0 ? "Out of stock" : stock <= 5 ? `Only ${stock} left` : "In stock"}</p>
        {hasOptions && (
          <fieldset className="mt-5"><legend className="text-sm font-medium">Size / colour</legend>
            <div className="mt-2 flex flex-wrap gap-2">{variants.map((v) => (
              <button key={v.id} type="button" onClick={() => { setVariantId(v.id); setQty(1); setAdded(false); }} disabled={!v.inventory?.quantity} aria-pressed={v.id === variantId}
                className={`rounded-full border px-4 py-2 text-sm disabled:line-through disabled:opacity-40 ${v.id === variantId ? "border-ink bg-ink text-cream" : "border-gold-300"}`}>{label(v) || "Standard"}</button>
            ))}</div>
          </fieldset>
        )}
        <label className="mt-5 block text-sm font-medium">Quantity
          <input type="number" min={1} max={Math.min(stock, 50)} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(Number(e.target.value) || 1, stock, 50)))} className="input mt-1 w-24" />
        </label>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn" disabled={!stock || !ready} onClick={addToCart}>Add to cart</button>
          <button className="btn-gold" disabled={!stock || !ready} onClick={() => { addToCart(); router.push("/checkout"); }}>Buy now</button>
          {whatsapp && <a className="btn-outline" target="_blank" rel="noreferrer" href={whatsappLink(whatsapp, `Hello, I am interested in ${p.name}${label(variant) ? ` (${label(variant)})` : ""} at ${naira(p.price)}. Is it available? ${url}`)}><MessageCircle className="h-4 w-4" /> Ask on WhatsApp</a>}
        </div>
        {added && <p role="status" className="mt-3 text-sm text-sage-800">Added to your cart.</p>}
        <div className="mt-8 whitespace-pre-line text-stone-700">{p.description}</div>
      </div>
    </div>
  );
}
