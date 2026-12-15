"use client";
import { useState } from "react";
import { saveProduct } from "@/app/actions/admin";
import type { State } from "@/app/actions/shop";
import { ActionForm, Field } from "./ActionForm";
import type { Product } from "@/lib/types";

type Row = { key: string; id?: string; size: string; color: string; quantity: number; was?: number; low: number };
const blank = (): Row => ({ key: crypto.randomUUID(), size: "", color: "", quantity: 0, low: 3 });

export function ProductForm({ product, categories }: { product?: Product; categories: { id: string; name: string; section: string }[] }) {
  const initial = () => product?.product_variants.map((v) => ({ key: v.id, id: v.id, size: v.size ?? "", color: v.color ?? "", quantity: v.inventory?.quantity ?? 0, was: v.inventory?.quantity ?? 0, low: v.inventory?.low_stock_threshold ?? 3 })) ?? [blank()];
  const [rows, setRows] = useState<Row[]>(initial);
  const set = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  // Reload after saving so new rows get their database ids.
  const save = async (s: State, f: FormData) => {
    const result = await saveProduct(s, f);
    if (result.message) window.location.reload();
    return result;
  };
  return (
    <ActionForm action={save} submit="Save product" className="card space-y-4">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="variants" value={JSON.stringify(rows.map(({ key, ...r }) => r))} />
      <Field label="Name" name="name" defaultValue={product?.name} />
      <Field label="Web address (optional)" name="slug" required={false} defaultValue={product?.slug} />
      <label className="block text-sm font-medium">Category
        <select name="category_id" required defaultValue={product?.category_id ?? ""} className="input mt-1"><option value="">Choose</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.section}: {c.name}</option>)}</select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price (₦)" name="price" type="number" min="0" step="0.01" defaultValue={product?.price} />
        <Field label="Old price (₦, shows as offer)" name="compare_at_price" type="number" min="0" step="0.01" required={false} defaultValue={product?.compare_at_price} />
      </div>
      <label className="block text-sm font-medium">Description<textarea name="description" rows={5} defaultValue={product?.description} className="input mt-1" /></label>
      <fieldset><legend className="text-sm font-medium">Sizes, colours and stock</legend>
        <div className="mt-1 grid grid-cols-[1fr_1fr_4rem_4rem_auto] gap-2 text-xs text-stone-500"><span>Size</span><span>Colour</span><span>Stock</span><span>Low at</span><span /></div>
        {rows.map((r) => (
          <div key={r.key} className="mt-2 grid grid-cols-[1fr_1fr_4rem_4rem_auto] items-center gap-2">
            <input className="input" aria-label="Size" value={r.size} onChange={(e) => set(r.key, { size: e.target.value })} />
            <input className="input" aria-label="Colour" value={r.color} onChange={(e) => set(r.key, { color: e.target.value })} />
            <input className="input" aria-label="Stock" type="number" min="0" value={r.quantity} onChange={(e) => set(r.key, { quantity: Number(e.target.value) })} />
            <input className="input" aria-label="Low stock level" type="number" min="0" value={r.low} onChange={(e) => set(r.key, { low: Number(e.target.value) })} />
            <button type="button" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} aria-label="Remove row">✕</button>
          </div>
        ))}
        <button type="button" onClick={() => setRows([...rows, blank()])} className="mt-2 text-sm underline">Add size / colour</button>
      </fieldset>
      <label className="flex gap-2"><input type="checkbox" name="is_published" defaultChecked={product?.is_published} /> Visible in the shop</label>
      <label className="flex gap-2"><input type="checkbox" name="is_featured" defaultChecked={product?.is_featured} /> Featured on homepage</label>
    </ActionForm>
  );
}
