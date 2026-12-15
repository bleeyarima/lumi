import Link from "next/link";
import { createDiscount } from "@/app/actions/admin";
import { ActionForm, Field } from "@/components/ActionForm";
import { RowActions } from "@/components/admin";
import { BannerForm } from "@/components/BannerForm";
import { naira } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page() {
  const { db } = await requireAdmin();
  const [codes, banners, reviews, subs] = await Promise.all([
    db.from("discount_codes").select("*").order("created_at", { ascending: false }),
    db.from("banners").select("*").order("placement").order("sort_order"),
    db.from("customer_reviews").select("*, products(name)").order("created_at", { ascending: false }).limit(50),
    db.from("newsletter_subscribers").select("email").order("created_at", { ascending: false }).limit(1000),
  ]);
  return (
    <>
      <h1 className="h1">Marketing</h1>
      <p className="text-sm">The homepage announcement is in <Link className="underline" href="/admin/settings">Settings</Link>. Feature products from each product page.</p>
      <h2 className="h2">Discount codes</h2>
      <ActionForm action={createDiscount} submit="Create code" className="card grid gap-3 sm:grid-cols-3">
        <Field label="Code" name="code" />
        <label className="block text-sm font-medium">Type<select name="kind" className="input mt-1"><option value="percent">Percent off</option><option value="fixed">Naira off</option></select></label>
        <Field label="Value" name="value" type="number" min="1" />
        <Field label="Minimum order (₦)" name="min_order" type="number" required={false} />
        <Field label="Maximum uses" name="max_uses" type="number" required={false} />
        <Field label="Expires" name="expires_at" type="date" required={false} />
      </ActionForm>
      {codes.data?.map((c) => <div key={c.id} className="card flex flex-wrap justify-between gap-2"><span><b>{c.code}</b> · {c.kind === "percent" ? `${c.value}%` : naira(c.value)} · used {c.used_count}{c.max_uses ? `/${c.max_uses}` : ""} · {c.is_active ? "active" : "off"}</span><RowActions table="discount_codes" id={c.id} on={c.is_active} onLabel="Turn off" offLabel="Turn on" /></div>)}
      <h2 className="h2">Banners and gallery</h2>
      <BannerForm />
      {banners.data?.map((b) => <div key={b.id} className="card flex flex-wrap justify-between gap-2"><span>{b.placement}: {b.title || "(image)"} {b.is_active ? "" : "(hidden)"}</span><RowActions table="banners" id={b.id} on={b.is_active} onLabel="Hide" offLabel="Show" /></div>)}
      <h2 className="h2">Customer reviews</h2>
      {reviews.data?.map((r: any) => <div key={r.id} className="card flex flex-wrap justify-between gap-2"><span>{r.rating}★ {r.author_name} on {r.products?.name}: {r.comment}</span><RowActions table="customer_reviews" id={r.id} on={r.is_approved} onLabel="Unpublish" offLabel="Approve" /></div>)}
      <h2 className="h2">Newsletter subscribers ({subs.data?.length ?? 0})</h2>
      <textarea readOnly rows={5} className="input" aria-label="Subscriber emails" value={subs.data?.map((s) => s.email).join("\n") ?? ""} />
    </>
  );
}
