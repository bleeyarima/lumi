import { ProductForm } from "@/components/ProductForm";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page() {
  const { db } = await requireAdmin();
  const { data } = await db.from("categories").select("id,name,section").order("section").order("sort_order");
  return <><h1 className="h1">New product</h1><p className="text-sm">Save first, then add photos.</p><ProductForm categories={data ?? []} /></>;
}
