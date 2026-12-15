import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { addReview } from "@/app/actions/shop";
import { ActionForm, Field } from "@/components/ActionForm";
import { ProductGrid } from "@/components/ProductCard";
import { ProductView } from "@/components/ProductView";
import { getProduct, getSettings, PRODUCT_SELECT, stockOf, tidy } from "@/lib/data";
import { siteUrl } from "@/lib/format";
import { createClient, getUser } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found" };
  const description = p.description.slice(0, 155) || `Buy ${p.name} from Lumi's Spark.`;
  return { title: p.name, description, alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, description, images: p.product_images[0]?.url } };
}

export default async function Page({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const db = await createClient();
  const [s, user, related, reviews] = await Promise.all([
    getSettings(), getUser(),
    db.from("products").select(PRODUCT_SELECT).eq("category_id", p.category_id).eq("is_published", true).neq("id", p.id).limit(4),
    db.from("customer_reviews").select("id,author_name,rating,comment").eq("product_id", p.id).eq("is_approved", true).limit(20),
  ]);
  const url = `${siteUrl()}/product/${p.slug}`;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description,
    image: p.product_images.map((i) => i.url), brand: { "@type": "Brand", name: s.business_name },
    offers: { "@type": "Offer", url, priceCurrency: "NGN", price: Number(p.price), availability: `https://schema.org/${stockOf(p) ? "InStock" : "OutOfStock"}` },
  };
  return (
    <div className="py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="wrap"><ProductView p={p} whatsapp={s.whatsapp_number} url={url} /></div>
      <section className="wrap mt-16 grid gap-8 md:grid-cols-2">
        <div><h2 className="h2">Reviews</h2>
          {reviews.data?.length ? reviews.data.map((r) => <p key={r.id} className="card mt-3">{"★".repeat(r.rating)} {r.comment}<span className="mt-2 block text-sm text-stone-500">{r.author_name}</span></p>) : <p className="mt-3 text-stone-500">No reviews yet.</p>}
        </div>
        {user ? (
          <ActionForm action={addReview} submit="Send review" className="card space-y-4">
            <input type="hidden" name="product_id" value={p.id} />
            <Field label="Your name" name="author_name" />
            <label className="block text-sm font-medium">Rating<select name="rating" className="input mt-1">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select></label>
            <label className="block text-sm font-medium">Comment<textarea name="comment" required minLength={3} maxLength={800} className="input mt-1" /></label>
          </ActionForm>
        ) : <p className="card self-start"><a className="underline" href={`/login?next=/product/${p.slug}`}>Sign in</a> to leave a review.</p>}
      </section>
      <ProductGrid title="You may also like" items={tidy(related.data)} />
    </div>
  );
}
