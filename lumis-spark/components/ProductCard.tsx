import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { stockOf } from "@/lib/data";
import { naira } from "@/lib/format";
import { Spark } from "./Logo";

export function ProductCard({ p }: { p: Product }) {
  const img = p.product_images[0];
  const soldOut = stockOf(p) === 0;
  return (
    <Link href={`/product/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gold-100">
        {img ? <Image src={img.url} alt={img.alt || p.name} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />
          : <span className="flex h-full items-center justify-center"><Spark className="h-12 w-12 opacity-40" /></span>}
        {soldOut ? <span className="badge bg-ink text-cream">Sold out</span> : p.compare_at_price ? <span className="badge bg-sage-700 text-white">Offer</span> : null}
      </div>
      <p className="mt-3 text-xs uppercase tracking-wide text-stone-500">{p.categories.name}</p>
      <h3 className="line-clamp-2 text-sm font-medium md:text-base">{p.name}</h3>
      <p className="mt-1 font-semibold">{naira(p.price)} {p.compare_at_price && <s className="ml-1 text-sm font-normal text-stone-400">{naira(p.compare_at_price)}</s>}</p>
    </Link>
  );
}

export function ProductGrid({ items, title, href }: { items: Product[]; title?: string; href?: string }) {
  if (!items.length) return null;
  return (
    <section className="wrap mt-16">
      {title && <div className="mb-6 flex items-end justify-between"><h2 className="h2">{title}</h2>{href && <Link href={href} className="text-sm underline">View all</Link>}</div>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  );
}
