import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { ProductGrid } from "@/components/ProductCard";
import { Instagram } from "@/components/Icons";
import { Spark } from "@/components/Logo";
import { bestSellers, getBanners, getSettings, listProducts } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const db = await createClient();
  const [s, banners, featured, fresh, best, offers, reviews] = await Promise.all([
    getSettings(), getBanners(), listProducts({ featured: true, limit: 4 }), listProducts(), bestSellers(), listProducts({ onSale: true, limit: 4 }),
    db.from("customer_reviews").select("id,author_name,rating,comment").eq("is_approved", true).order("created_at", { ascending: false }).limit(3),
  ]);
  const hero = banners.find((b) => b.placement === "hero");
  const promos = banners.filter((b) => b.placement === "promo");
  const gallery = banners.filter((b) => b.placement === "instagram" && b.image_url).slice(0, 6);
  return (
    <>
      <section className="wrap grid items-center gap-8 py-10 md:grid-cols-2 md:py-20">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-gold-700">{s.tagline}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight md:text-6xl">{hero?.title || "Style for you. Warmth for your home."}</h1>
          <p className="mt-4 max-w-md text-stone-600">{hero?.subtitle || "Lumi Fashion Hub and Lumi Kitchen & Household: fashion and everyday essentials chosen to light up your household."}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/fashion" className="btn">Shop Fashion</Link>
            <Link href="/kitchen" className="btn-gold">Shop Kitchen &amp; Household</Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-gradient-to-br from-gold-100 via-gold-200 to-sage-100 md:aspect-square">
          {hero?.image_url ? <Image src={hero.image_url} alt={hero.title || ""} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            : <span className="flex h-full items-center justify-center"><Spark className="h-32 w-32" /></span>}
        </div>
      </section>
      {promos.map((b) => (
        <section key={b.id} className="wrap mb-4">
          <Link href={b.link || "/fashion"} className="relative block overflow-hidden rounded-2xl bg-ink px-6 py-12 text-cream md:px-12">
            {b.image_url && <Image src={b.image_url} alt="" fill sizes="100vw" className="object-cover opacity-50" />}
            <span className="relative block font-display text-2xl md:text-4xl">{b.title}</span>
            <span className="relative mt-2 block text-sm">{b.subtitle}</span>
          </Link>
        </section>
      ))}
      <ProductGrid title="Featured" items={featured} />
      <ProductGrid title="New arrivals" items={fresh} />
      <ProductGrid title="Best sellers" items={best} />
      <ProductGrid title="Current offers" items={offers} />
      <section className="wrap mt-16 grid gap-4 md:grid-cols-2">
        <div className="card"><h2 className="h2">Who we are</h2><p className="mt-3 text-stone-600">{s.description}</p><Link href="/about" className="mt-3 inline-block underline">Our story</Link></div>
        <div className="card bg-sage-100"><h2 className="h2">Shop from your phone</h2><p className="mt-3 text-stone-700">Order online or ask us about any item on WhatsApp. We are open {s.hours}.</p><Link href="/contact" className="btn mt-4">Contact us</Link></div>
      </section>
      {!!reviews.data?.length && (
        <section className="wrap mt-16"><h2 className="h2 mb-6">What customers say</h2>
          <div className="grid gap-4 md:grid-cols-3">{reviews.data.map((r) => (
            <figure key={r.id} className="card">
              <div className="flex text-gold-500" aria-label={`${r.rating} out of 5`}>{Array.from({ length: r.rating }, (_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
              <blockquote className="mt-3">{r.comment}</blockquote><figcaption className="mt-3 text-sm text-stone-500">{r.author_name}</figcaption>
            </figure>
          ))}</div>
        </section>
      )}
      {s.instagram && (
        <section className="wrap mt-16 text-center">
          <h2 className="h2">On Instagram</h2>
          <a href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 underline"><Instagram /> @{s.instagram}</a>
          <div className="mt-6 grid grid-cols-3 gap-2 md:grid-cols-6">{gallery.map((g) => (
            <a key={g.id} href={g.link?.startsWith("https://") ? g.link : `https://instagram.com/${s.instagram}`} target="_blank" rel="noreferrer" className="relative aspect-square overflow-hidden rounded-xl">
              <Image src={g.image_url!} alt={g.title || "Instagram post"} fill sizes="(max-width: 768px) 33vw, 16vw" className="object-cover" />
            </a>
          ))}</div>
        </section>
      )}
    </>
  );
}
