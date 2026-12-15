import { saveCategory } from "@/app/actions/admin";
import { ActionForm, Field } from "@/components/ActionForm";
import { RowActions } from "@/components/admin";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page() {
  const { db } = await requireAdmin();
  const { data } = await db.from("categories").select("*, products(count)").order("section").order("sort_order");
  return (
    <>
      <h1 className="h1">Categories</h1>
      <ActionForm action={saveCategory} submit="Add category" className="card grid gap-3 sm:grid-cols-3">
        <Field label="Name" name="name" />
        <label className="block text-sm font-medium">Store<select name="section" className="input mt-1"><option value="fashion">Fashion</option><option value="kitchen">Kitchen & Household</option></select></label>
        <Field label="Order" name="sort_order" type="number" required={false} />
      </ActionForm>
      <ul className="space-y-2">{data?.map((c: any) => (
        <li key={c.id} className="card flex justify-between gap-3"><span>{c.section}: {c.name} ({c.products[0]?.count ?? 0})</span><RowActions table="categories" id={c.id} remove={!c.products[0]?.count} /></li>
      ))}</ul>
    </>
  );
}
