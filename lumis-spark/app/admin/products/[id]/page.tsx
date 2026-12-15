import { notFound } from "next/navigation";
import { deleteProduct } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ProductImages } from "@/components/ImageUpload";
import { ProductForm } from "@/components/ProductForm";
import { PRODUCT_SELECT, tidy } from "@/lib/data";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireAdmin();
  const [{ data }, cats] = await Promise.all([
    db.from("products").select(PRODUCT_SELECT).eq("id", (await params).id).maybeSingle(),
    db.from("categories").select("id,name,section").order("section").order("sort_order"),
  ]);
  if (!data) notFound();
  const p = tidy([data])[0];
  return (
    <>
      <h1 className="h1">{p.name}</h1>
      <ProductImages productId={p.id} images={p.product_images} />
      <ProductForm product={p} categories={cats.data ?? []} />
      <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><ConfirmButton message="Delete this product permanently? Past orders keep their record.">Delete product</ConfirmButton></form>
    </>
  );
}
