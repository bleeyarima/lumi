import Link from "next/link";
import { getSettings } from "@/lib/data";

export const metadata = { title: "About Us", alternates: { canonical: "/about" } };

export default async function About() {
  const s = await getSettings();
  return (
    <article className="wrap max-w-3xl py-12">
      <h1 className="h1">About {s.business_name}</h1>
      <p className="mt-4 text-lg text-stone-700">{s.description}</p>
      <h2 className="h2 mt-10">Our philosophy</h2>
      <p className="mt-3 text-stone-600">A spark brightens a whole room. We want what you wear and what you use at home to bring that brightness to your household.</p>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="card"><h2 className="font-display text-xl">Lumi Fashion Hub</h2><p className="mt-2 text-stone-600">Women&rsquo;s clothing, apparel and fashion accessories.</p><Link href="/fashion" className="btn mt-4">Shop Fashion</Link></div>
        <div className="card"><h2 className="font-display text-xl">Lumi Kitchen &amp; Household</h2><p className="mt-2 text-stone-600">Kitchen products, household supplies and home essentials.</p><Link href="/kitchen" className="btn-gold mt-4">Shop Household</Link></div>
      </div>
    </article>
  );
}
